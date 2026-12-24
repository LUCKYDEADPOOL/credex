import { z } from "zod";
import { MODELS, type ProviderId } from "./models";

export const TASK_TYPES = [
  "chat",
  "classification_extraction",
  "summarisation",
  "code_generation",
  "rag_qa",
  "agentic_multi_step",
] as const;

export type TaskType = (typeof TASK_TYPES)[number];

export const TASK_TYPE_LABELS: Record<TaskType, string> = {
  chat: "Chat / Assistant",
  classification_extraction: "Classification / Extraction",
  summarisation: "Summarisation",
  code_generation: "Code Generation",
  rag_qa: "RAG / Q&A",
  agentic_multi_step: "Agentic / Multi-step",
};

export const QUALITY_REQUIREMENTS = [
  "must_stay_frontier",
  "good_enough",
  "cheapest_that_works",
] as const;

export type QualityRequirement = (typeof QUALITY_REQUIREMENTS)[number];

export const QUALITY_REQUIREMENT_OPTIONS: ReadonlyArray<{
  value: QualityRequirement;
  label: string;
  description: string;
}> = [
  {
    value: "must_stay_frontier",
    label: "Must stay frontier",
    description: "Zero tolerance for quality drop; keep top-tier reasoning",
  },
  {
    value: "good_enough",
    label: "Good enough is fine",
    description: "Mid-tier models acceptable if accuracy holds",
  },
  {
    value: "cheapest_that_works",
    label: "Cheapest that works",
    description: "Aggressive downgrade to smallest viable model",
  },
];

export const providerIdSchema = z.enum([
  "openai",
  "anthropic",
  "google",
  "mistral",
  "deepseek",
  "groq",
]);

export const workloadLineSchema = z
  .object({
    id: z.string().min(1),
    label: z.string().max(80).default(""),
    providerId: providerIdSchema,
    modelId: z.string().min(1),
    requestsPerMonth: z.number().int().min(1).max(1_000_000_000),
    avgInputTokens: z.number().int().min(1).max(2_000_000),
    avgOutputTokens: z.number().int().min(0).max(500_000),
    taskType: z.enum(TASK_TYPES),
    qualityRequirement: z.enum(QUALITY_REQUIREMENTS),
    repeatedPrefixShare: z.number().min(0).max(100),
    batchEligibleShare: z.number().min(0).max(100),
  })
  .superRefine((line, ctx) => {
    const validModel = MODELS.some(
      (m) => m.id === line.modelId && m.providerId === line.providerId
    );
    if (!validModel) {
      ctx.addIssue({
        code: z.ZodIssueCode.custom,
        path: ["modelId"],
        message: `Model "${line.modelId}" does not belong to provider "${line.providerId}".`,
      });
    }
  });

export type WorkloadLine = z.infer<typeof workloadLineSchema>;

export const workloadListSchema = z.array(workloadLineSchema).min(1).max(25);

export const DEFAULT_WORKLOAD_LINES: WorkloadLine[] = [
  {
    id: "example-support-chat",
    label: "Customer support chat",
    providerId: "openai",
    modelId: "gpt-4o",
    requestsPerMonth: 40_000,
    avgInputTokens: 2_400,
    avgOutputTokens: 450,
    taskType: "chat",
    qualityRequirement: "good_enough",
    repeatedPrefixShare: 65,
    batchEligibleShare: 0,
  },
  {
    id: "example-nightly-tagging",
    label: "Nightly ticket tagging",
    providerId: "anthropic",
    modelId: "claude-sonnet-4-5",
    requestsPerMonth: 200_000,
    avgInputTokens: 900,
    avgOutputTokens: 80,
    taskType: "classification_extraction",
    qualityRequirement: "cheapest_that_works",
    repeatedPrefixShare: 30,
    batchEligibleShare: 100,
  },
];

export function createBlankWorkloadLine(
  providerId: ProviderId = "openai"
): WorkloadLine {
  const firstModel =
    MODELS.find((m) => m.providerId === providerId) ?? MODELS[0];
  return {
    id:
      typeof crypto !== "undefined" && typeof crypto.randomUUID === "function"
        ? crypto.randomUUID()
        : `line-${Date.now()}-${Math.random().toString(36).slice(2, 8)}`,
    label: "",
    providerId: firstModel.providerId,
    modelId: firstModel.id,
    requestsPerMonth: 10_000,
    avgInputTokens: 1_200,
    avgOutputTokens: 300,
    taskType: "chat",
    qualityRequirement: "good_enough",
    repeatedPrefixShare: 25,
    batchEligibleShare: 0,
  };
}
