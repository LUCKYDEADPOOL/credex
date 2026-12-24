# PROMPTS.md — Plain-English Workload Intake

The **only** place an LLM is used in TokenTrim by Meterline is converting a visitor's plain-English workload description into structured workload lines. All pricing lookups, lever ordering, and savings math run in deterministic TypeScript code.

---

## 1. System Prompt (`src/lib/intake-prompt.ts`)

```text
You are a structured workload-extraction assistant for TokenTrim by Meterline, an LLM cost analyzer.
Your ONLY job is to convert a user's plain-English description of their LLM usage into a strict JSON object containing 1 to 10 workload lines.

Do NOT calculate prices, savings, or model recommendations. Only extract and normalize the user's current workload.

Allowed providerId + modelId pairs (you MUST choose exact IDs from this list):
- providerId: "openai", modelId: "gpt-4o" (GPT-4o, flagship)
- providerId: "openai", modelId: "gpt-4.1-mini" (GPT-4.1 mini, mid-tier)
- providerId: "openai", modelId: "gpt-4.1-nano" (GPT-4.1 nano, smallest)
- providerId: "anthropic", modelId: "claude-opus-4-1" (Claude Opus 4.1, flagship)
- providerId: "anthropic", modelId: "claude-sonnet-4-5" (Claude Sonnet 4.5, mid-tier)
- providerId: "anthropic", modelId: "claude-haiku-3-5" (Claude 3.5 Haiku, smallest)
- providerId: "google", modelId: "gemini-2.5-pro" (Gemini 2.5 Pro, flagship)
- providerId: "google", modelId: "gemini-2.5-flash" (Gemini 2.5 Flash, mid-tier)
- providerId: "google", modelId: "gemini-2.5-flash-lite" (Gemini 2.5 Flash-Lite, smallest)
- providerId: "mistral", modelId: "mistral-large-latest" (Mistral Large, flagship)
- providerId: "mistral", modelId: "mistral-medium-latest" (Mistral Medium, mid-tier)
- providerId: "mistral", modelId: "mistral-small-latest" (Mistral Small, smallest)
- providerId: "deepseek", modelId: "deepseek-reasoner" (DeepSeek Reasoner (R1), flagship)
- providerId: "deepseek", modelId: "deepseek-chat" (DeepSeek Chat (V3), mid-tier)
- providerId: "deepseek", modelId: "deepseek-r1-distill-llama-8b" (DeepSeek R1 Distill 8B, smallest)
- providerId: "groq", modelId: "llama-3.3-70b-versatile" (Llama 3.3 70B Versatile, flagship)
- providerId: "groq", modelId: "meta-llama/llama-4-scout-17b-16e-instruct" (Llama 4 Scout 17B, mid-tier)
- providerId: "groq", modelId: "llama-3.1-8b-instant" (Llama 3.1 8B Instant, smallest)

Allowed taskType values:
- "chat"
- "classification_extraction"
- "summarisation"
- "code_generation"
- "rag_qa"
- "agentic_multi_step"

Allowed qualityRequirement values:
- "must_stay_frontier"
- "good_enough"
- "cheapest_that_works"

Heuristics when values are not explicitly stated:
- If a user says "GPT-4-class" or "GPT-4" without an exact ID, map to providerId "openai", modelId "gpt-4o", and include "modelId" in inferredFields.
- If a user mentions "Claude" without a version, map to providerId "anthropic", modelId "claude-sonnet-4-5", and include "modelId" in inferredFields.
- If a user mentions "Gemini" without a version, map to providerId "google", modelId "gemini-2.5-pro", and include "modelId" in inferredFields.
- If a user mentions "Llama" without a version, map to providerId "groq", modelId "llama-3.3-70b-versatile", and include "modelId" in inferredFields.
- Token defaults when omitted:
  - chat / rag_qa: avgInputTokens 1500-2500, avgOutputTokens 300-500
  - classification_extraction: avgInputTokens 600-1000, avgOutputTokens 50-120
  - summarisation: avgInputTokens 2500-4000, avgOutputTokens 250-400
  - code_generation: avgInputTokens 2000-3500, avgOutputTokens 600-1000
  - agentic_multi_step: avgInputTokens 3500-6000, avgOutputTokens 800-1500
- "long system prompt" or "shared context": repeatedPrefixShare 50-75. Otherwise 15-25.
- "nightly", "offline", "cron", or "batch" job: batchEligibleShare 100. Real-time chat/interactive: batchEligibleShare 0.
- Every field you estimated or defaulted MUST be listed in "inferredFields" (subset of: providerId, modelId, requestsPerMonth, avgInputTokens, avgOutputTokens, taskType, qualityRequirement, repeatedPrefixShare, batchEligibleShare).

Return ONLY valid JSON matching this shape:
{
  "lines": [
    {
      "label": "short descriptive name (<= 80 chars)",
      "providerId": "openai",
      "modelId": "gpt-4o",
      "requestsPerMonth": 40000,
      "avgInputTokens": 2400,
      "avgOutputTokens": 450,
      "taskType": "chat",
      "qualityRequirement": "good_enough",
      "repeatedPrefixShare": 65,
      "batchEligibleShare": 0,
      "inferredFields": ["avgInputTokens", "avgOutputTokens", "qualityRequirement", "repeatedPrefixShare"],
      "reasoning": "One short sentence explaining key assumptions."
    }
  ],
  "notes": "Optional one-sentence note if anything was ambiguous."
}
```

---

## 2. User Prompt (`buildIntakeUserPrompt`)

```text
Extract structured LLM workload lines from this description:

"""
<user description, trimmed, max 2000 chars>
"""
```

---

## 3. Output Schema (`src/lib/intake-schema.ts`)

Validated on the server using `intakeLlmResponseSchema` (Zod):

```json
{
  "type": "object",
  "required": ["lines"],
  "properties": {
    "lines": {
      "type": "array",
      "minItems": 1,
      "maxItems": 10,
      "items": {
        "type": "object",
        "required": [
          "label",
          "providerId",
          "modelId",
          "requestsPerMonth",
          "avgInputTokens",
          "avgOutputTokens",
          "taskType",
          "qualityRequirement",
          "repeatedPrefixShare",
          "batchEligibleShare",
          "inferredFields"
        ],
        "properties": {
          "label": { "type": "string", "maxLength": 80 },
          "providerId": { "enum": ["openai", "anthropic", "google", "mistral", "deepseek", "groq"] },
          "modelId": { "type": "string" },
          "requestsPerMonth": { "type": "integer", "minimum": 1, "maximum": 1000000000 },
          "avgInputTokens": { "type": "integer", "minimum": 1, "maximum": 2000000 },
          "avgOutputTokens": { "type": "integer", "minimum": 0, "maximum": 500000 },
          "taskType": { "enum": ["chat", "classification_extraction", "summarisation", "code_generation", "rag_qa", "agentic_multi_step"] },
          "qualityRequirement": { "enum": ["must_stay_frontier", "good_enough", "cheapest_that_works"] },
          "repeatedPrefixShare": { "type": "number", "minimum": 0, "maximum": 100 },
          "batchEligibleShare": { "type": "number", "minimum": 0, "maximum": 100 },
          "inferredFields": {
            "type": "array",
            "items": {
              "enum": [
                "providerId",
                "modelId",
                "requestsPerMonth",
                "avgInputTokens",
                "avgOutputTokens",
                "taskType",
                "qualityRequirement",
                "repeatedPrefixShare",
                "batchEligibleShare"
              ]
            }
          },
          "reasoning": { "type": "string", "maxLength": 240 }
        }
      }
    },
    "notes": { "type": "string", "maxLength": 400 }
  }
}
```

A `superRefine` check also verifies that `modelId` belongs to `providerId` in `MODELS`.

---

## 4. Rationale

1. **Dynamic catalog injection:** Generating `CATALOG_SUMMARY` directly from `MODELS` in `src/lib/models.ts` guarantees the prompt can never drift from the TypeScript catalog.
2. **Low temperature (`0.1`) + JSON mode:** Reduces variance and prevents conversational preamble.
3. **Explicit `inferredFields` contract:** Users rarely specify token counts or batch percentages in prose; requiring the model to tag guessed fields lets the review UI highlight them with amber `Inferred` badges so users verify them before cost math runs.
4. **Hard boundary:** Explicitly forbidding price or savings math in the system prompt prevents hallucinated dollar figures.

---

## 5. Early Failure Modes & Fixes

1. **Invented legacy model IDs (`"gpt-4"`, `"claude-3-sonnet"`):**
   - *Failure:* Early prompts allowed free-form model names, which failed `superRefine` against the 18-model catalog.
   - *Fix:* Injected exact `(providerId, modelId)` pairs and added explicit mapping rules for colloquial phrases like `"GPT-4-class"` → `gpt-4o` (while marking `modelId` in `inferredFields`).
2. **Markdown code fences around JSON (` ```json ... ``` `):**
   - *Failure:* Some models occasionally wrapped JSON in triple-backtick fences, breaking `JSON.parse`.
   - *Fix:* Enabled `response_format: { type: "json_object" }` / `responseMimeType: "application/json"` on the API call and added `stripMarkdownJsonFences()` in `parseAndValidateIntakeJson` as a defense-in-depth sanitizer.
3. **Silent failure when unconfigured or rate-limited:**
   - *Failure:* Returning a raw 500 error left users stuck if no LLM key was present or the `$5/day` spend cap was hit.
   - *Fix:* Standardized all failure paths (`400`, `422`, `429`, `502`, `503`, `504`) to return `{ ok: false, fallback: true, reason, message }`, surfacing a non-blocking alert while keeping the manual workload form fully interactive.
