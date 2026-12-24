import {
  getModelPricing,
  getRequiredTierScore,
  PRICING_CATALOG,
  TIER_SCORE_LABELS,
  type ModelPricingSpec,
  type QualityTierScore,
} from "./pricing";
import type { WorkloadLine } from "./workload-schema";

export const CACHE_HIT_RATE = 0.85;
export const ROUTING_EASY_REQUEST_SHARE = 0.4;
export const ROUTING_TARGET_MODEL_ID = "llama-3.1-8b-instant";
export const METERLINE_COMMITTED_DISCOUNT = 0.2;

export const LEVER_ORDER = [
  "downgrade",
  "batch",
  "caching",
  "routing",
  "meterline",
] as const;

export type LeverKey = (typeof LEVER_ORDER)[number];

export interface LeverBreakdown {
  downgrade: number;
  batch: number;
  caching: number;
  routing: number;
  meterline: number;
}

export interface ModelOptionSummary {
  modelId: string;
  modelName: string;
  providerId: string;
  monthlyCost: number;
  tierScore: QualityTierScore;
  tierLabel: string;
  tradeoff: string;
}

export interface LineCostResult {
  lineId: string;
  label: string;
  currentModel: ModelPricingSpec;
  recommendedModel: ModelPricingSpec;
  currentMonthlyCost: number;
  optimizedListMonthlyCost: number;
  finalWithMeterlineMonthlyCost: number;
  monthlySavingsList: number;
  monthlySavingsWithMeterline: number;
  levers: LeverBreakdown;
  topOptions: ModelOptionSummary[];
  reason: string;
  routingAssumedSplit: string | null;
}

export type SavingsBand = "minimal" | "moderate" | "high";

export interface PortfolioCostResult {
  lines: LineCostResult[];
  currentMonthlyTotal: number;
  optimizedListMonthlyTotal: number;
  finalWithMeterlineMonthlyTotal: number;
  monthlySavingsList: number;
  annualSavingsList: number;
  monthlySavingsWithMeterline: number;
  annualSavingsWithMeterline: number;
  levers: LeverBreakdown;
  savingsBand: SavingsBand;
  honestSummary: string;
}

export function calculateBaseMonthlyCost(
  line: Pick<
    WorkloadLine,
    "requestsPerMonth" | "avgInputTokens" | "avgOutputTokens"
  >,
  model: Pick<ModelPricingSpec, "inputPer1M" | "outputPer1M">
): number {
  const inputM = (line.requestsPerMonth * line.avgInputTokens) / 1_000_000;
  const outputM = (line.requestsPerMonth * line.avgOutputTokens) / 1_000_000;
  return inputM * model.inputPer1M + outputM * model.outputPer1M;
}

function buildTradeoffNote(
  candidate: ModelPricingSpec,
  current: ModelPricingSpec,
  candidateCost: number,
  currentCost: number,
  taskType: WorkloadLine["taskType"]
): string {
  const tierScore = candidate.taskTiers[taskType];
  if (candidate.id === current.id) {
    return "Your current baseline model.";
  }
  const pctDiff =
    currentCost > 0
      ? Math.round(((currentCost - candidateCost) / currentCost) * 100)
      : 0;
  const costPhrase =
    pctDiff >= 0 ? `${pctDiff}% cheaper base rate` : `${Math.abs(pctDiff)}% higher base rate`;
  return `${TIER_SCORE_LABELS[tierScore]} tier for this task; ${costPhrase}.`;
}

export function evaluateWorkloadLine(line: WorkloadLine): LineCostResult {
  const currentModel = getModelPricing(line.modelId);
  const currentMonthlyCost = calculateBaseMonthlyCost(line, currentModel);
  const requiredScore = getRequiredTierScore(line.qualityRequirement);

  const eligibleCandidates = PRICING_CATALOG.filter(
    (m) => m.taskTiers[line.taskType] >= requiredScore
  )
    .map((model) => ({
      model,
      monthlyCost: calculateBaseMonthlyCost(line, model),
    }))
    .sort((a, b) => {
      if (Math.abs(a.monthlyCost - b.monthlyCost) > 1e-6) {
        return a.monthlyCost - b.monthlyCost;
      }
      const tierDiff =
        b.model.taskTiers[line.taskType] - a.model.taskTiers[line.taskType];
      if (tierDiff !== 0) return tierDiff;
      return a.model.id === currentModel.id ? -1 : 1;
    });

  const cheapestEligible = eligibleCandidates[0];
  const canDowngrade =
    Boolean(cheapestEligible) &&
    cheapestEligible.monthlyCost < currentMonthlyCost - 1e-6;

  const recommendedModel = canDowngrade
    ? cheapestEligible.model
    : currentModel;
  const afterDowngradeCost = canDowngrade
    ? cheapestEligible.monthlyCost
    : currentMonthlyCost;
  const downgradeSavings = Math.max(0, currentMonthlyCost - afterDowngradeCost);

  // Lever 2: Batch pricing on the RETAINED/RECOMMENDED model
  const batchShare = line.batchEligibleShare / 100;
  const batchEffectiveDiscount =
    recommendedModel.supportsBatch && recommendedModel.batchMultiplier < 1
      ? batchShare * (1 - recommendedModel.batchMultiplier)
      : 0;
  const batchSavings = afterDowngradeCost * batchEffectiveDiscount;
  const afterBatchCost = Math.max(0, afterDowngradeCost - batchSavings);

  // Lever 3: Prompt caching ONLY on the retained/recommended model
  // Scaled by (1 - batchEffectiveDiscount) to avoid double-counting batch savings.
  let cachingSavings = 0;
  const prefixShare = line.repeatedPrefixShare / 100;
  if (
    recommendedModel.supportsPromptCaching &&
    recommendedModel.cacheReadPer1M !== null &&
    prefixShare > 0
  ) {
    const cacheWritePer1M =
      recommendedModel.cacheWritePer1M ?? recommendedModel.inputPer1M;
    const effectiveCachedInputPer1M =
      CACHE_HIT_RATE * recommendedModel.cacheReadPer1M +
      (1 - CACHE_HIT_RATE) * cacheWritePer1M;

    if (effectiveCachedInputPer1M < recommendedModel.inputPer1M) {
      const inputTokensM =
        (line.requestsPerMonth * line.avgInputTokens) / 1_000_000;
      const rawCacheSavings =
        inputTokensM *
        prefixShare *
        (recommendedModel.inputPer1M - effectiveCachedInputPer1M) *
        (1 - batchEffectiveDiscount);
      cachingSavings = Math.min(afterBatchCost, Math.max(0, rawCacheSavings));
    }
  }
  const afterCachingCost = Math.max(0, afterBatchCost - cachingSavings);

  // Lever 4: Routing 40% of real-time requests to a compact model
  // Disabled when user requires frontier or model is already smallest tier.
  let routingSavings = 0;
  let routingAssumedSplit: string | null = null;
  if (
    line.qualityRequirement !== "must_stay_frontier" &&
    recommendedModel.tier !== "smallest" &&
    batchShare < 1
  ) {
    const routerTarget = getModelPricing(ROUTING_TARGET_MODEL_ID);
    const routerBaseCost = calculateBaseMonthlyCost(line, routerTarget);
    if (routerBaseCost < afterDowngradeCost - 1e-6) {
      const realtimeShare = 1 - batchShare;
      const savingsRatio = 1 - routerBaseCost / afterDowngradeCost;
      routingSavings =
        afterCachingCost *
        realtimeShare *
        ROUTING_EASY_REQUEST_SHARE *
        savingsRatio;
      routingAssumedSplit = `40% of real-time traffic routed to ${routerTarget.name}, 60% kept on ${recommendedModel.name}`;
    }
  }
  const afterRoutingCost = Math.max(0, afterCachingCost - routingSavings);

  // Lever 5: Meterline flat 20% committed capacity discount on remaining spend
  const meterlineSavings = afterRoutingCost * METERLINE_COMMITTED_DISCOUNT;
  const finalWithMeterlineMonthlyCost = Math.max(
    0,
    afterRoutingCost - meterlineSavings
  );

  const topOptions: ModelOptionSummary[] = eligibleCandidates
    .slice(0, 3)
    .map(({ model, monthlyCost }) => ({
      modelId: model.id,
      modelName: model.name,
      providerId: model.providerId,
      monthlyCost,
      tierScore: model.taskTiers[line.taskType],
      tierLabel: TIER_SCORE_LABELS[model.taskTiers[line.taskType]],
      tradeoff: buildTradeoffNote(
        model,
        currentModel,
        monthlyCost,
        currentMonthlyCost,
        line.taskType
      ),
    }));

  const reasonParts: string[] = [];
  if (canDowngrade) {
    reasonParts.push(
      `Switch from ${currentModel.name} to ${recommendedModel.name} for ${line.taskType.replaceAll("_", " ")}`
    );
  } else {
    reasonParts.push(`Keep ${recommendedModel.name} as the lowest-cost model meeting your quality bar`);
  }
  if (batchSavings > 0.01) {
    reasonParts.push(`apply ${line.batchEligibleShare}% async batching`);
  }
  if (cachingSavings > 0.01) {
    reasonParts.push(`cache ${line.repeatedPrefixShare}% repeated prefix`);
  }
  if (routingSavings > 0.01) {
    reasonParts.push("route 40% of simple real-time queries");
  }

  return {
    lineId: line.id,
    label: line.label || `${currentModel.name} workload`,
    currentModel,
    recommendedModel,
    currentMonthlyCost,
    optimizedListMonthlyCost: afterRoutingCost,
    finalWithMeterlineMonthlyCost,
    monthlySavingsList: Math.max(0, currentMonthlyCost - afterRoutingCost),
    monthlySavingsWithMeterline: Math.max(
      0,
      currentMonthlyCost - finalWithMeterlineMonthlyCost
    ),
    levers: {
      downgrade: downgradeSavings,
      batch: batchSavings,
      caching: cachingSavings,
      routing: routingSavings,
      meterline: meterlineSavings,
    },
    topOptions,
    reason: `${reasonParts.join(", ")}.`,
    routingAssumedSplit,
  };
}

export function evaluatePortfolio(lines: WorkloadLine[]): PortfolioCostResult {
  const results = lines.map(evaluateWorkloadLine);

  const currentMonthlyTotal = results.reduce(
    (sum, r) => sum + r.currentMonthlyCost,
    0
  );
  const optimizedListMonthlyTotal = results.reduce(
    (sum, r) => sum + r.optimizedListMonthlyCost,
    0
  );
  const finalWithMeterlineMonthlyTotal = results.reduce(
    (sum, r) => sum + r.finalWithMeterlineMonthlyCost,
    0
  );

  const levers: LeverBreakdown = {
    downgrade: results.reduce((s, r) => s + r.levers.downgrade, 0),
    batch: results.reduce((s, r) => s + r.levers.batch, 0),
    caching: results.reduce((s, r) => s + r.levers.caching, 0),
    routing: results.reduce((s, r) => s + r.levers.routing, 0),
    meterline: results.reduce((s, r) => s + r.levers.meterline, 0),
  };

  const monthlySavingsList = Math.max(
    0,
    currentMonthlyTotal - optimizedListMonthlyTotal
  );
  const monthlySavingsWithMeterline = Math.max(
    0,
    currentMonthlyTotal - finalWithMeterlineMonthlyTotal
  );

  let savingsBand: SavingsBand = "moderate";
  let honestSummary =
    "Meaningful optimization available across model selection, caching, batching, and routing.";

  if (monthlySavingsWithMeterline < 50) {
    savingsBand = "minimal";
    honestSummary =
      "Your workload is already cost-efficient (under $50/mo in total savings). We won't invent savings—sign up for price-drop alerts instead.";
  } else if (monthlySavingsWithMeterline > 1000) {
    savingsBand = "high";
    honestSummary =
      "High-savings workload (over $1,000/mo). Combining model routing with Meterline's 20% committed-capacity discount unlocks major annual savings.";
  }

  return {
    lines: results,
    currentMonthlyTotal,
    optimizedListMonthlyTotal,
    finalWithMeterlineMonthlyTotal,
    monthlySavingsList,
    annualSavingsList: monthlySavingsList * 12,
    monthlySavingsWithMeterline,
    annualSavingsWithMeterline: monthlySavingsWithMeterline * 12,
    levers,
    savingsBand,
    honestSummary,
  };
}
