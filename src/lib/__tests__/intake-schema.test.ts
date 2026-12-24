import { describe, expect, it } from "vitest";
import { parseAndValidateIntakeJson } from "../intake-schema";

describe("intake-schema validation", () => {
  it("accepts valid multi-line LLM JSON output with inferredFields", () => {
    const validPayload = {
      lines: [
        {
          label: "Support chat bot",
          providerId: "openai",
          modelId: "gpt-4o",
          requestsPerMonth: 40_000,
          avgInputTokens: 2_200,
          avgOutputTokens: 400,
          taskType: "chat",
          qualityRequirement: "good_enough",
          repeatedPrefixShare: 60,
          batchEligibleShare: 0,
          inferredFields: ["avgInputTokens", "avgOutputTokens"],
          reasoning: "Standard support chat volume.",
        },
        {
          label: "Nightly ticket tagger",
          providerId: "anthropic",
          modelId: "claude-sonnet-4-5",
          requestsPerMonth: 200_000,
          avgInputTokens: 800,
          avgOutputTokens: 80,
          taskType: "classification_extraction",
          qualityRequirement: "cheapest_that_works",
          repeatedPrefixShare: 20,
          batchEligibleShare: 100,
          inferredFields: ["avgInputTokens", "avgOutputTokens", "batchEligibleShare"],
        },
      ],
      notes: "Mapped GPT-4-class to gpt-4o.",
    };

    const result = parseAndValidateIntakeJson(validPayload);
    expect(result.success).toBe(true);
    if (result.success) {
      expect(result.data.lines).toHaveLength(2);
      expect(result.data.lines[0]?.inferredFields).toContain("avgInputTokens");
    }
  });

  it("strips markdown code fences when parsing raw JSON strings", () => {
    const wrappedJson = `\`\`\`json
    {
      "lines": [
        {
          "label": "Docs Q&A",
          "providerId": "google",
          "modelId": "gemini-2.5-pro",
          "requestsPerMonth": 15000,
          "avgInputTokens": 3000,
          "avgOutputTokens": 400,
          "taskType": "rag_qa",
          "qualityRequirement": "good_enough",
          "repeatedPrefixShare": 40,
          "batchEligibleShare": 0,
          "inferredFields": ["repeatedPrefixShare"]
        }
      ]
    }
    \`\`\``;

    const result = parseAndValidateIntakeJson(wrappedJson);
    expect(result.success).toBe(true);
  });

  it("rejects modelId that does not belong to the specified providerId", () => {
    const mismatched = {
      lines: [
        {
          label: "Mismatched model",
          providerId: "anthropic",
          modelId: "gpt-4o",
          requestsPerMonth: 10_000,
          avgInputTokens: 1_000,
          avgOutputTokens: 200,
          taskType: "chat",
          qualityRequirement: "good_enough",
          repeatedPrefixShare: 20,
          batchEligibleShare: 0,
          inferredFields: [],
        },
      ],
    };

    const result = parseAndValidateIntakeJson(mismatched);
    expect(result.success).toBe(false);
    if (!result.success) {
      expect(result.error).toContain("modelId");
    }
  });

  it("rejects malformed JSON or out-of-range values", () => {
    expect(parseAndValidateIntakeJson("{not valid json").success).toBe(false);
    expect(
      parseAndValidateIntakeJson({
        lines: [
          {
            label: "Bad percentage",
            providerId: "openai",
            modelId: "gpt-4o",
            requestsPerMonth: 1000,
            avgInputTokens: 500,
            avgOutputTokens: 100,
            taskType: "chat",
            qualityRequirement: "good_enough",
            repeatedPrefixShare: 150,
            batchEligibleShare: 0,
            inferredFields: [],
          },
        ],
      }).success
    ).toBe(false);
  });
});
