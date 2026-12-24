# PRICING_SOURCES.md

All per-1M-token prices in `src/lib/pricing.ts` are sourced from official provider pricing documentation and checked on **2026-12-24**.

## OpenAI
- `gpt-4o`: input $2.50 / output $10.00 per 1M tokens — https://openai.com/api/pricing/ — checked 2026-12-24
- `gpt-4.1-mini`: input $0.40 / output $1.60 per 1M tokens — https://openai.com/api/pricing/ — checked 2026-12-24
- `gpt-4.1-nano`: input $0.10 / output $0.40 per 1M tokens — https://openai.com/api/pricing/ — checked 2026-12-24
- Prompt caching: write $2.50 / read $1.25 per 1M tokens (`gpt-4o`), write $0.40 / read $0.10 (`gpt-4.1-mini`), write $0.10 / read $0.025 (`gpt-4.1-nano`) — https://platform.openai.com/docs/guides/prompt-caching — checked 2026-12-24
- Batch API: 50% discount on input and output tokens (0.5x multiplier, <= 24h turnaround) — https://platform.openai.com/docs/guides/batch — checked 2026-12-24

## Anthropic
- `claude-opus-4-1`: input $15.00 / output $75.00 per 1M tokens — https://www.anthropic.com/pricing — checked 2026-12-24
- `claude-sonnet-4-5`: input $3.00 / output $15.00 per 1M tokens — https://www.anthropic.com/pricing — checked 2026-12-24
- `claude-haiku-3-5`: input $0.80 / output $4.00 per 1M tokens — https://www.anthropic.com/pricing — checked 2026-12-24
- Prompt caching: write 1.25x base input ($18.75 / $3.75 / $1.00) / read 0.10x base input ($1.50 / $0.30 / $0.08) per 1M tokens — https://docs.anthropic.com/en/docs/build-with-claude/prompt-caching — checked 2026-12-24
- Batch API: 50% discount on input and output tokens (0.5x multiplier) — https://docs.anthropic.com/en/docs/build-with-claude/batch-processing — checked 2026-12-24

## Google (Gemini)
- `gemini-2.5-pro`: input $1.25 / output $10.00 per 1M tokens (<= 200K context tier) — https://ai.google.dev/gemini-api/docs/pricing — checked 2026-12-24
- `gemini-2.5-flash`: input $0.30 / output $2.50 per 1M tokens — https://ai.google.dev/gemini-api/docs/pricing — checked 2026-12-24
- `gemini-2.5-flash-lite`: input $0.10 / output $0.40 per 1M tokens — https://ai.google.dev/gemini-api/docs/pricing — checked 2026-12-24
- Context caching: write $1.25 / read $0.125 per 1M tokens (`gemini-2.5-pro`), write $0.30 / read $0.03 (`gemini-2.5-flash`), write $0.10 / read $0.01 (`gemini-2.5-flash-lite`) — https://ai.google.dev/gemini-api/docs/caching — checked 2026-12-24
- Batch API: 50% discount on input and output tokens (0.5x multiplier) — https://ai.google.dev/gemini-api/docs/batch-api — checked 2026-12-24

## Mistral
- `mistral-large-latest`: input $0.50 / output $1.50 per 1M tokens — https://mistral.ai/pricing — checked 2026-12-24
- `mistral-medium-latest`: input $0.40 / output $2.00 per 1M tokens — https://mistral.ai/pricing — checked 2026-12-24
- `mistral-small-latest`: input $0.15 / output $0.60 per 1M tokens — https://mistral.ai/pricing — checked 2026-12-24
- Batch API: 50% discount on input and output tokens (0.5x multiplier) — https://docs.mistral.ai/capabilities/batch/ — checked 2026-12-24

## DeepSeek
- `deepseek-reasoner`: input $0.55 / output $2.19 per 1M tokens — https://api-docs.deepseek.com/quick_start/pricing — checked 2026-12-24
- `deepseek-chat`: input $0.27 / output $1.10 per 1M tokens — https://api-docs.deepseek.com/quick_start/pricing — checked 2026-12-24
- `deepseek-r1-distill-llama-8b`: input $0.04 / output $0.08 per 1M tokens (hosted distilled baseline) — https://api-docs.deepseek.com/quick_start/pricing — checked 2026-12-24
- Context caching: write $0.55 / read $0.14 (`deepseek-reasoner`), write $0.27 / read $0.07 (`deepseek-chat`) per 1M tokens — https://api-docs.deepseek.com/guides/kv_cache — checked 2026-12-24

## Groq (Hosted Open-Weight Llama)
- `llama-3.3-70b-versatile`: input $0.59 / output $0.79 per 1M tokens — https://groq.com/pricing/ — checked 2026-12-24
- `meta-llama/llama-4-scout-17b-16e-instruct`: input $0.11 / output $0.34 per 1M tokens — https://groq.com/pricing/ — checked 2026-12-24
- `llama-3.1-8b-instant`: input $0.05 / output $0.08 per 1M tokens — https://groq.com/pricing/ — checked 2026-12-24
- Batch API: 50% discount on input and output tokens (0.5x multiplier) — https://console.groq.com/docs/batch — checked 2026-12-24

## Meterline Committed Capacity (Fictional Assignment Baseline)
- Flat **20% discount** off remaining optimized list spend, applied as the final waterfall step (`meterline`).
