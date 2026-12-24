import { describe, expect, it } from "vitest";
import {
  calculateBaseMonthlyCost,
  evaluatePortfolio,
  evaluateWorkloadLine,
  METERLINE_COMMITTED_DISCOUNT,
} from "../cost-engine";
import { getModelPricing } from "../pricing";
import type { WorkloadLine } from "../workload-schema";

function makeLine(overrides: Partial<WorkloadLine> = {}): WorkloadLine {
  return {
    id: "test-line-1",
    label: "Test workload",
    providerId: "openai",
    modelId: "gpt-4o",
    requestsPerMonth: 100_000,
    avgInputTokens: 2_000,
    avgOutputTokens: 500,
    taskType: "chat",
    qualityRequirement: "good_enough",
    repeatedPrefixShare: 60,
    batchEligibleShare: 0,
    ...overrides,
  };
}

describe("cost-engine", () => {
  it("calculates current monthly cost accurately from published per-1M rates", () => {
    const line = makeLine({
      providerId: "openai",
      modelId: "gpt-4o",
      requestsPerMonth: 100_000,
      avgInputTokens: 2_000,
      avgOutputTokens: 500,
    });
    const model = getModelPricing("gpt-4o");
    // 200M input * $2.50 + 50M output * $10.00 = $500 + $500 = $1000
    const cost = calculateBaseMonthlyCost(line, model);
    expect(cost).toBeCloseTo(1000, 6);
  });

  it("downgrades to the cheapest model that meets the task quality requirement", () => {
    const line = makeLine({
      providerId: "anthropic",
      modelId: "claude-opus-4-1",
      taskType: "classification_extraction",
      qualityRequirement: "cheapest_that_works",
      repeatedPrefixShare: 0,
      batchEligibleShare: 0,
    });
    const result = evaluateWorkloadLine(line);
    expect(result.recommendedModel.id).not.toBe("claude-opus-4-1");
    expect(result.levers.downgrade).toBeGreaterThan(0);
    expect(result.topOptions.length).toBe(3);
  });

  it("does not double-count prompt caching on a replaced model and preserves waterfall sum", () => {
    // Classification with cheapest_that_works downgrades from gpt-4o (supports caching)
    // to deepseek-r1-distill-llama-8b (supportsPromptCaching: false).
    // Caching savings MUST be 0 because we do not credit caching on the replaced gpt-4o.
    const line = makeLine({
      providerId: "openai",
      modelId: "gpt-4o",
      taskType: "classification_extraction",
      qualityRequirement: "cheapest_that_works",
      repeatedPrefixShare: 80,
      batchEligibleShare: 50,
    });
    const result = evaluateWorkloadLine(line);

    expect(result.recommendedModel.supportsPromptCaching).toBe(false);
    expect(result.levers.caching).toBe(0);

    const sumOfLevers =
      result.levers.downgrade +
      result.levers.batch +
      result.levers.caching +
      result.levers.routing +
      result.levers.meterline;

    expect(sumOfLevers + result.finalWithMeterlineMonthlyCost).toBeCloseTo(
      result.currentMonthlyCost,
      6
    );
  });

  it("respects must_stay_frontier by blocking mid/small downgrades and routing", () => {
    const line = makeLine({
      providerId: "openai",
      modelId: "gpt-4o",
      taskType: "code_generation",
      qualityRequirement: "must_stay_frontier",
      repeatedPrefixShare: 50,
      batchEligibleShare: 0,
    });
    const result = evaluateWorkloadLine(line);

    expect(result.recommendedModel.taskTiers.code_generation).toBe(3);
    expect(result.levers.routing).toBe(0);
    expect(result.routingAssumedSplit).toBeNull();
  });

  it("applies batch pricing only to batchEligibleShare on batch-capable models", () => {
    const line = makeLine({
      providerId: "openai",
      modelId: "gpt-4.1-nano",
      taskType: "classification_extraction",
      qualityRequirement: "cheapest_that_works",
      requestsPerMonth: 1_000_000,
      avgInputTokens: 1_000,
      avgOutputTokens: 200,
      repeatedPrefixShare: 0,
      batchEligibleShare: 100,
    });
    // 100% batch on a model with 0.5x batch multiplier -> 50% batch savings if kept,
    // or if downgraded to deepseek-r1-distill-llama-8b (supportsBatch: false), batch savings = 0.
    const result = evaluateWorkloadLine(line);
    if (!result.recommendedModel.supportsBatch) {
      expect(result.levers.batch).toBe(0);
    } else {
      expect(result.levers.batch).toBeGreaterThan(0);
    }
  });

  it("applies flat 20% Meterline committed capacity discount on remaining optimized spend", () => {
    const line = makeLine({
      providerId: "openai",
      modelId: "gpt-4o",
      requestsPerMonth: 50_000,
      avgInputTokens: 1_500,
      avgOutputTokens: 300,
    });
    const result = evaluateWorkloadLine(line);
    expect(result.levers.meterline).toBeCloseTo(
      result.optimizedListMonthlyCost * METERLINE_COMMITTED_DISCOUNT,
      6
    );
    expect(result.finalWithMeterlineMonthlyCost).toBeCloseTo(
      result.optimizedListMonthlyCost * (1 - METERLINE_COMMITTED_DISCOUNT),
      6
    );
  });

  it("flags minimal (<$50/mo) and high (>$1,000/mo) savings bands honestly", () => {
    const tinyPortfolio = evaluatePortfolio([
      makeLine({
        id: "tiny",
        providerId: "groq",
        modelId: "llama-3.1-8b-instant",
        taskType: "classification_extraction",
        qualityRequirement: "cheapest_that_works",
        requestsPerMonth: 5_000,
        avgInputTokens: 500,
        avgOutputTokens: 50,
        repeatedPrefixShare: 0,
        batchEligibleShare: 0,
      }),
    ]);
    expect(tinyPortfolio.savingsBand).toBe("minimal");
    expect(tinyPortfolio.monthlySavingsWithMeterline).toBeLessThan(50);

    const largePortfolio = evaluatePortfolio([
      makeLine({
        id: "large",
        providerId: "anthropic",
        modelId: "claude-opus-4-1",
        requestsPerMonth: 500_000,
        avgInputTokens: 2_000,
        avgOutputTokens: 500,
        qualityRequirement: "good_enough",
      }),
    ]);
    expect(largePortfolio.savingsBand).toBe("high");
    expect(largePortfolio.monthlySavingsWithMeterline).toBeGreaterThan(1000);
  });
});
