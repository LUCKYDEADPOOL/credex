# TESTS.md

All automated unit tests run with **Vitest** (`npm test`).

## Run Commands

```bash
npm test
```

To run lint, type-check, and tests together:

```bash
npm run lint && npm run typecheck && npm test
```

---

## Test Suite Inventory (11 Automated Tests)

### 1. Cost Engine (`src/lib/__tests__/cost-engine.test.ts` — 7 tests)
1. **Base monthly cost calculation:** Verifies `(requests * tokens / 1M) * rate` math on `gpt-4o`.
2. **Quality-gated model downgrade:** Verifies `claude-opus-4-1` on `classification_extraction` (`cheapest_that_works`) downgrades to the cheapest eligible model and returns 3 ranked alternatives.
3. **Non-double-counting & waterfall conservation:** Proves that downgrading from `gpt-4o` (caching-capable) to a model without native prompt caching sets `levers.caching === 0` (never crediting caching on the replaced model), and asserts `sum(levers) + finalWithMeterlineMonthlyCost === currentMonthlyCost`.
4. **Frontier guardrail:** Asserts `must_stay_frontier` keeps a Tier-3 model and sets `levers.routing === 0` and `routingAssumedSplit === null`.
5. **Batch eligibility math:** Verifies batch discount only applies when the retained/recommended model supports async batching.
6. **Meterline 20% committed capacity discount:** Verifies the flat 20% discount applies strictly to `optimizedListMonthlyCost` after list-price levers.
7. **Honest savings bands (`<$50/mo` and `>$1,000/mo`):** Verifies `savingsBand === "minimal"` for already-efficient compact workloads and `savingsBand === "high"` for high-spend frontier workloads.

### 2. LLM Intake Schema Validation (`src/lib/__tests__/intake-schema.test.ts` — 4 tests)
8. **Valid multi-line extraction:** Validates a multi-line LLM JSON payload with `inferredFields` and `notes`.
9. **Markdown fence sanitization:** Verifies `parseAndValidateIntakeJson()` strips ` ```json ... ``` ` wrappers before Zod validation.
10. **Provider/model mismatch rejection:** Asserts `modelId: "gpt-4o"` with `providerId: "anthropic"` fails `superRefine` validation.
11. **Malformed JSON & range rejection:** Asserts invalid JSON syntax and out-of-range percentages (`> 100`) are rejected cleanly.
