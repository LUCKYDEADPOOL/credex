import { NextRequest, NextResponse } from "next/server";
import {
  buildIntakeUserPrompt,
  INTAKE_SYSTEM_PROMPT,
} from "@/lib/intake-prompt";
import {
  intakeRequestSchema,
  parseAndValidateIntakeJson,
  toDraftWorkloadLines,
} from "@/lib/intake-schema";
import {
  canSpendEstimatedCost,
  checkAndRecordIpRateLimit,
  getClientIp,
  recordLlmSpend,
} from "@/lib/rate-limit";

const LLM_TIMEOUT_MS = 12_000;
const ESTIMATED_MAX_CALL_COST_USD = 0.005;

interface LlmCallResult {
  rawText: string;
  estimatedCostUsd: number;
  providerUsed: "openai" | "gemini";
}

async function callOpenAiIntake(description: string): Promise<LlmCallResult> {
  const apiKey = process.env.OPENAI_API_KEY;
  if (!apiKey) {
    throw new Error("OPENAI_API_KEY is not configured");
  }

  const response = await fetch("https://api.openai.com/v1/chat/completions", {
    method: "POST",
    headers: {
      "Content-Type": "application/json",
      Authorization: `Bearer ${apiKey}`,
    },
    body: JSON.stringify({
      model: process.env.OPENAI_INTAKE_MODEL || "gpt-4o-mini",
      temperature: 0.1,
      max_tokens: 1200,
      response_format: { type: "json_object" },
      messages: [
        { role: "system", content: INTAKE_SYSTEM_PROMPT },
        { role: "user", content: buildIntakeUserPrompt(description) },
      ],
    }),
    signal: AbortSignal.timeout(LLM_TIMEOUT_MS),
  });

  if (!response.ok) {
    throw new Error(`OpenAI upstream error: ${response.status}`);
  }

  const data = (await response.json()) as {
    choices?: Array<{ message?: { content?: string } }>;
    usage?: { prompt_tokens?: number; completion_tokens?: number };
  };

  const rawText = data.choices?.[0]?.message?.content;
  if (!rawText) {
    throw new Error("OpenAI returned empty content");
  }

  const promptTokens = data.usage?.prompt_tokens ?? 1000;
  const completionTokens = data.usage?.completion_tokens ?? 400;
  // gpt-4o-mini list price: $0.15 / 1M input, $0.60 / 1M output
  const estimatedCostUsd =
    (promptTokens * 0.15 + completionTokens * 0.6) / 1_000_000;

  return { rawText, estimatedCostUsd, providerUsed: "openai" };
}

async function callGeminiIntake(description: string): Promise<LlmCallResult> {
  const apiKey = process.env.GEMINI_API_KEY;
  if (!apiKey) {
    throw new Error("GEMINI_API_KEY is not configured");
  }

  const model = process.env.GEMINI_INTAKE_MODEL || "gemini-2.5-flash";
  const url = `https://generativelanguage.googleapis.com/v1beta/models/${encodeURIComponent(model)}:generateContent?key=${encodeURIComponent(apiKey)}`;

  const response = await fetch(url, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({
      systemInstruction: {
        parts: [{ text: INTAKE_SYSTEM_PROMPT }],
      },
      contents: [
        {
          role: "user",
          parts: [{ text: buildIntakeUserPrompt(description) }],
        },
      ],
      generationConfig: {
        temperature: 0.1,
        maxOutputTokens: 1200,
        responseMimeType: "application/json",
      },
    }),
    signal: AbortSignal.timeout(LLM_TIMEOUT_MS),
  });

  if (!response.ok) {
    throw new Error(`Gemini upstream error: ${response.status}`);
  }

  const data = (await response.json()) as {
    candidates?: Array<{
      content?: { parts?: Array<{ text?: string }> };
    }>;
    usageMetadata?: {
      promptTokenCount?: number;
      candidatesTokenCount?: number;
    };
  };

  const rawText = data.candidates?.[0]?.content?.parts?.[0]?.text;
  if (!rawText) {
    throw new Error("Gemini returned empty content");
  }

  const promptTokens = data.usageMetadata?.promptTokenCount ?? 1000;
  const completionTokens = data.usageMetadata?.candidatesTokenCount ?? 400;
  // gemini-2.5-flash list price: $0.30 / 1M input, $2.50 / 1M output
  const estimatedCostUsd =
    (promptTokens * 0.3 + completionTokens * 2.5) / 1_000_000;

  return { rawText, estimatedCostUsd, providerUsed: "gemini" };
}

function fallbackResponse(
  status: number,
  reason: string,
  message: string,
  headers?: HeadersInit
) {
  return NextResponse.json(
    {
      ok: false,
      fallback: true,
      reason,
      message,
    },
    { status, headers }
  );
}

export async function POST(request: NextRequest) {
  if (process.env.AI_INTAKE_ENABLED === "false") {
    return fallbackResponse(
      503,
      "disabled",
      "AI intake is currently turned off. Please enter or edit your workload manually below."
    );
  }

  let body: unknown;
  try {
    body = await request.json();
  } catch {
    return fallbackResponse(
      400,
      "bad_request",
      "Invalid request body. Please use the manual workload form below."
    );
  }

  const parsedInput = intakeRequestSchema.safeParse(body);
  if (!parsedInput.success) {
    const msg =
      parsedInput.error.issues[0]?.message ??
      "Invalid workload description length.";
    return fallbackResponse(400, "validation_error", msg);
  }

  const ip = getClientIp(request.headers);
  const rateCheck = checkAndRecordIpRateLimit(ip);
  if (!rateCheck.allowed) {
    const retryHeaders = rateCheck.retryAfterSeconds
      ? { "Retry-After": String(rateCheck.retryAfterSeconds) }
      : undefined;
    return fallbackResponse(
      429,
      rateCheck.reason ?? "rate_limited",
      "Too many AI intake requests from your connection. Please wait a moment or use the manual workload form below.",
      retryHeaders
    );
  }

  if (!canSpendEstimatedCost(ESTIMATED_MAX_CALL_COST_USD)) {
    return fallbackResponse(
      429,
      "daily_cap",
      "Daily AI intake budget ($5.00/day) has been reached. You can still enter and edit your workload manually below."
    );
  }

  const hasOpenAi = Boolean(process.env.OPENAI_API_KEY);
  const hasGemini = Boolean(process.env.GEMINI_API_KEY);

  if (!hasOpenAi && !hasGemini) {
    return fallbackResponse(
      503,
      "unconfigured",
      "No server LLM key is configured right now. Use the manual workload form below—everything works without AI."
    );
  }

  try {
    const result = hasOpenAi
      ? await callOpenAiIntake(parsedInput.data.description)
      : await callGeminiIntake(parsedInput.data.description);

    recordLlmSpend(Math.max(result.estimatedCostUsd, 0.0002));

    const validated = parseAndValidateIntakeJson(result.rawText);
    if (!validated.success) {
      return fallbackResponse(
        422,
        "invalid_output",
        "AI returned an incomplete workload format. Please enter or adjust your workload manually below."
      );
    }

    return NextResponse.json({
      ok: true,
      provider: result.providerUsed,
      lines: toDraftWorkloadLines(validated.data.lines),
      notes: validated.data.notes ?? null,
    });
  } catch (err) {
    const isTimeout =
      err instanceof Error &&
      (err.name === "TimeoutError" || err.name === "AbortError");
    return fallbackResponse(
      isTimeout ? 504 : 502,
      isTimeout ? "timeout" : "upstream_error",
      isTimeout
        ? "AI intake timed out after 12s. Please use the manual workload form below."
        : "AI intake is temporarily unavailable. Please use the manual workload form below."
    );
  }
}
