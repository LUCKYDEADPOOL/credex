import { MODELS, type ModelSpec, type ModelTier, type ProviderId } from "./models";
import type { QualityRequirement, TaskType } from "./workload-schema";

export type QualityTierScore = 1 | 2 | 3;

export interface ModelPricingSpec extends ModelSpec {
  inputPer1M: number;
  outputPer1M: number;
  cacheReadPer1M: number | null;
  cacheWritePer1M: number | null;
  /** Multiplier applied to list price when using async <=24h batch API (e.g. 0.5 = 50% off). */
  batchMultiplier: number;
  /** Quality tier per task type: 3 = frontier, 2 = solid mid-tier, 1 = compact/basic. */
  taskTiers: Record<TaskType, QualityTierScore>;
}

export const PRICING_CATALOG: readonly ModelPricingSpec[] = [
  // OpenAI
  {
    ...MODELS.find((m) => m.id === "gpt-4o")!,
    inputPer1M: 2.5,
    outputPer1M: 10.0,
    cacheReadPer1M: 1.25,
    cacheWritePer1M: 2.5,
    batchMultiplier: 0.5,
    taskTiers: {
      chat: 3,
      classification_extraction: 3,
      summarisation: 3,
      code_generation: 3,
      rag_qa: 3,
      agentic_multi_step: 3,
    },
  },
  {
    ...MODELS.find((m) => m.id === "gpt-4.1-mini")!,
    inputPer1M: 0.4,
    outputPer1M: 1.6,
    cacheReadPer1M: 0.1,
    cacheWritePer1M: 0.4,
    batchMultiplier: 0.5,
    taskTiers: {
      chat: 2,
      classification_extraction: 3,
      summarisation: 2,
      code_generation: 2,
      rag_qa: 2,
      agentic_multi_step: 2,
    },
  },
  {
    ...MODELS.find((m) => m.id === "gpt-4.1-nano")!,
    inputPer1M: 0.1,
    outputPer1M: 0.4,
    cacheReadPer1M: 0.025,
    cacheWritePer1M: 0.1,
    batchMultiplier: 0.5,
    taskTiers: {
      chat: 1,
      classification_extraction: 2,
      summarisation: 2,
      code_generation: 1,
      rag_qa: 1,
      agentic_multi_step: 1,
    },
  },

  // Anthropic
  {
    ...MODELS.find((m) => m.id === "claude-opus-4-1")!,
    inputPer1M: 15.0,
    outputPer1M: 75.0,
    cacheReadPer1M: 1.5,
    cacheWritePer1M: 18.75,
    batchMultiplier: 0.5,
    taskTiers: {
      chat: 3,
      classification_extraction: 3,
      summarisation: 3,
      code_generation: 3,
      rag_qa: 3,
      agentic_multi_step: 3,
    },
  },
  {
    ...MODELS.find((m) => m.id === "claude-sonnet-4-5")!,
    inputPer1M: 3.0,
    outputPer1M: 15.0,
    cacheReadPer1M: 0.3,
    cacheWritePer1M: 3.75,
    batchMultiplier: 0.5,
    taskTiers: {
      chat: 3,
      classification_extraction: 3,
      summarisation: 3,
      code_generation: 3,
      rag_qa: 3,
      agentic_multi_step: 3,
    },
  },
  {
    ...MODELS.find((m) => m.id === "claude-haiku-3-5")!,
    inputPer1M: 0.8,
    outputPer1M: 4.0,
    cacheReadPer1M: 0.08,
    cacheWritePer1M: 1.0,
    batchMultiplier: 0.5,
    taskTiers: {
      chat: 2,
      classification_extraction: 2,
      summarisation: 2,
      code_generation: 1,
      rag_qa: 2,
      agentic_multi_step: 1,
    },
  },

  // Google Gemini
  {
    ...MODELS.find((m) => m.id === "gemini-2.5-pro")!,
    inputPer1M: 1.25,
    outputPer1M: 10.0,
    cacheReadPer1M: 0.125,
    cacheWritePer1M: 1.25,
    batchMultiplier: 0.5,
    taskTiers: {
      chat: 3,
      classification_extraction: 3,
      summarisation: 3,
      code_generation: 3,
      rag_qa: 3,
      agentic_multi_step: 3,
    },
  },
  {
    ...MODELS.find((m) => m.id === "gemini-2.5-flash")!,
    inputPer1M: 0.3,
    outputPer1M: 2.5,
    cacheReadPer1M: 0.03,
    cacheWritePer1M: 0.3,
    batchMultiplier: 0.5,
    taskTiers: {
      chat: 2,
      classification_extraction: 3,
      summarisation: 2,
      code_generation: 2,
      rag_qa: 2,
      agentic_multi_step: 2,
    },
  },
  {
    ...MODELS.find((m) => m.id === "gemini-2.5-flash-lite")!,
    inputPer1M: 0.1,
    outputPer1M: 0.4,
    cacheReadPer1M: 0.01,
    cacheWritePer1M: 0.1,
    batchMultiplier: 0.5,
    taskTiers: {
      chat: 1,
      classification_extraction: 2,
      summarisation: 2,
      code_generation: 1,
      rag_qa: 1,
      agentic_multi_step: 1,
    },
  },

  // Mistral
  {
    ...MODELS.find((m) => m.id === "mistral-large-latest")!,
    inputPer1M: 0.5,
    outputPer1M: 1.5,
    cacheReadPer1M: null,
    cacheWritePer1M: null,
    batchMultiplier: 0.5,
    taskTiers: {
      chat: 3,
      classification_extraction: 3,
      summarisation: 3,
      code_generation: 2,
      rag_qa: 3,
      agentic_multi_step: 2,
    },
  },
  {
    ...MODELS.find((m) => m.id === "mistral-medium-latest")!,
    inputPer1M: 0.4,
    outputPer1M: 2.0,
    cacheReadPer1M: null,
    cacheWritePer1M: null,
    batchMultiplier: 0.5,
    taskTiers: {
      chat: 2,
      classification_extraction: 2,
      summarisation: 2,
      code_generation: 2,
      rag_qa: 2,
      agentic_multi_step: 2,
    },
  },
  {
    ...MODELS.find((m) => m.id === "mistral-small-latest")!,
    inputPer1M: 0.15,
    outputPer1M: 0.6,
    cacheReadPer1M: null,
    cacheWritePer1M: null,
    batchMultiplier: 0.5,
    taskTiers: {
      chat: 1,
      classification_extraction: 2,
      summarisation: 2,
      code_generation: 1,
      rag_qa: 1,
      agentic_multi_step: 1,
    },
  },

  // DeepSeek
  {
    ...MODELS.find((m) => m.id === "deepseek-reasoner")!,
    inputPer1M: 0.55,
    outputPer1M: 2.19,
    cacheReadPer1M: 0.14,
    cacheWritePer1M: 0.55,
    batchMultiplier: 1.0,
    taskTiers: {
      chat: 3,
      classification_extraction: 3,
      summarisation: 3,
      code_generation: 3,
      rag_qa: 3,
      agentic_multi_step: 3,
    },
  },
  {
    ...MODELS.find((m) => m.id === "deepseek-chat")!,
    inputPer1M: 0.27,
    outputPer1M: 1.1,
    cacheReadPer1M: 0.07,
    cacheWritePer1M: 0.27,
    batchMultiplier: 1.0,
    taskTiers: {
      chat: 2,
      classification_extraction: 3,
      summarisation: 2,
      code_generation: 3,
      rag_qa: 2,
      agentic_multi_step: 2,
    },
  },
  {
    ...MODELS.find((m) => m.id === "deepseek-r1-distill-llama-8b")!,
    inputPer1M: 0.04,
    outputPer1M: 0.08,
    cacheReadPer1M: null,
    cacheWritePer1M: null,
    batchMultiplier: 1.0,
    taskTiers: {
      chat: 1,
      classification_extraction: 1,
      summarisation: 1,
      code_generation: 1,
      rag_qa: 1,
      agentic_multi_step: 1,
    },
  },

  // Groq (Hosted Open-Weight Llama)
  {
    ...MODELS.find((m) => m.id === "llama-3.3-70b-versatile")!,
    inputPer1M: 0.59,
    outputPer1M: 0.79,
    cacheReadPer1M: null,
    cacheWritePer1M: null,
    batchMultiplier: 0.5,
    taskTiers: {
      chat: 2,
      classification_extraction: 3,
      summarisation: 3,
      code_generation: 2,
      rag_qa: 2,
      agentic_multi_step: 2,
    },
  },
  {
    ...MODELS.find(
      (m) => m.id === "meta-llama/llama-4-scout-17b-16e-instruct"
    )!,
    inputPer1M: 0.11,
    outputPer1M: 0.34,
    cacheReadPer1M: null,
    cacheWritePer1M: null,
    batchMultiplier: 0.5,
    taskTiers: {
      chat: 2,
      classification_extraction: 2,
      summarisation: 2,
      code_generation: 1,
      rag_qa: 2,
      agentic_multi_step: 1,
    },
  },
  {
    ...MODELS.find((m) => m.id === "llama-3.1-8b-instant")!,
    inputPer1M: 0.05,
    outputPer1M: 0.08,
    cacheReadPer1M: null,
    cacheWritePer1M: null,
    batchMultiplier: 0.5,
    taskTiers: {
      chat: 1,
      classification_extraction: 2,
      summarisation: 1,
      code_generation: 1,
      rag_qa: 1,
      agentic_multi_step: 1,
    },
  },
] as const;

export function getModelPricing(modelId: string): ModelPricingSpec {
  const found = PRICING_CATALOG.find((m) => m.id === modelId);
  if (!found) {
    throw new Error(`Unknown model pricing ID: ${modelId}`);
  }
  return found;
}

export function getRequiredTierScore(
  requirement: QualityRequirement
): QualityTierScore {
  switch (requirement) {
    case "must_stay_frontier":
      return 3;
    case "good_enough":
      return 2;
    case "cheapest_that_works":
      return 1;
  }
}

export const TIER_SCORE_LABELS: Record<QualityTierScore, string> = {
  3: "Frontier",
  2: "Mid-tier",
  1: "Compact",
};

export type { ModelTier, ProviderId };
