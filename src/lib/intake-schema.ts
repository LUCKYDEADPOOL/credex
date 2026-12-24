import { z } from "zod";
import { MODELS } from "./models";
import {
  providerIdSchema,
  QUALITY_REQUIREMENTS,
  TASK_TYPES,
  type WorkloadLine,
} from "./workload-schema";

export const INTAKE_MAX_CHARS = 2000;

export const INFERRED_FIELD_NAMES = [
  "providerId",
  "modelId",
  "requestsPerMonth",
  "avgInputTokens",
  "avgOutputTokens",
  "taskType",
  "qualityRequirement",
  "repeatedPrefixShare",
  "batchEligibleShare",
] as const;

export type InferredFieldName = (typeof INFERRED_FIELD_NAMES)[number];

export const extractedWorkloadLineSchema = z
  .object({
    label: z.string().max(80).default("Extracted workload"),
    providerId: providerIdSchema,
    modelId: z.string().min(1),
    requestsPerMonth: z.number().int().min(1).max(1_000_000_000),
    avgInputTokens: z.number().int().min(1).max(2_000_000),
    avgOutputTokens: z.number().int().min(0).max(500_000),
    taskType: z.enum(TASK_TYPES),
    qualityRequirement: z.enum(QUALITY_REQUIREMENTS),
    repeatedPrefixShare: z.number().min(0).max(100),
    batchEligibleShare: z.number().min(0).max(100),
    inferredFields: z.array(z.enum(INFERRED_FIELD_NAMES)).default([]),
    reasoning: z.string().max(240).optional(),
  })
  .superRefine((line, ctx) => {
    const validModel = MODELS.some(
      (m) => m.id === line.modelId && m.providerId === line.providerId
    );
    if (!validModel) {
      ctx.addIssue({
        code: z.ZodIssueCode.custom,
        path: ["modelId"],
        message: `Model "${line.modelId}" is not in the catalog for provider "${line.providerId}".`,
      });
    }
  });

export type ExtractedWorkloadLine = z.infer<typeof extractedWorkloadLineSchema>;

export const intakeLlmResponseSchema = z.object({
  lines: z.array(extractedWorkloadLineSchema).min(1).max(10),
  notes: z.string().max(400).optional(),
});

export type IntakeLlmResponse = z.infer<typeof intakeLlmResponseSchema>;

export const intakeRequestSchema = z.object({
  description: z
    .string()
    .trim()
    .min(10, "Please describe your workload in at least 10 characters.")
    .max(
      INTAKE_MAX_CHARS,
      `Description must be ${INTAKE_MAX_CHARS} characters or fewer.`
    ),
});

export type ExtractedDraftLine = WorkloadLine & {
  inferredFields: InferredFieldName[];
  reasoning?: string;
};

export function toDraftWorkloadLines(
  lines: ExtractedWorkloadLine[]
): ExtractedDraftLine[] {
  return lines.map((line, idx) => ({
    id:
      typeof crypto !== "undefined" && typeof crypto.randomUUID === "function"
        ? crypto.randomUUID()
        : `draft-${Date.now()}-${idx}`,
    label: line.label,
    providerId: line.providerId,
    modelId: line.modelId,
    requestsPerMonth: line.requestsPerMonth,
    avgInputTokens: line.avgInputTokens,
    avgOutputTokens: line.avgOutputTokens,
    taskType: line.taskType,
    qualityRequirement: line.qualityRequirement,
    repeatedPrefixShare: Math.round(line.repeatedPrefixShare),
    batchEligibleShare: Math.round(line.batchEligibleShare),
    inferredFields: line.inferredFields,
    reasoning: line.reasoning,
  }));
}

function stripMarkdownJsonFences(text: string): string {
  const trimmed = text.trim();
  if (trimmed.startsWith("```")) {
    return trimmed
      .replace(/^```(?:json)?\s*/i, "")
      .replace(/\s*```$/, "")
      .trim();
  }
  return trimmed;
}

export function parseAndValidateIntakeJson(
  raw: unknown
):
  | { success: true; data: IntakeLlmResponse }
  | { success: false; error: string } {
  let candidate: unknown = raw;
  if (typeof raw === "string") {
    try {
      candidate = JSON.parse(stripMarkdownJsonFences(raw));
    } catch {
      return {
        success: false,
        error: "LLM output was not valid JSON.",
      };
    }
  }

  const result = intakeLlmResponseSchema.safeParse(candidate);
  if (!result.success) {
    const firstIssue = result.error.issues[0];
    return {
      success: false,
      error: firstIssue
        ? `Schema validation failed at ${firstIssue.path.join(".") || "root"}: ${firstIssue.message}`
        : "LLM output failed schema validation.",
    };
  }

  return { success: true, data: result.data };
}
