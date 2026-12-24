# MODEL_TIERS.md

Every model in `src/lib/pricing.ts` is assigned a per-task quality score:
- **Tier 3 (`Frontier`):** Meets `"must_stay_frontier"`, `"good_enough"`, and `"cheapest_that_works"`.
- **Tier 2 (`Mid-tier`):** Meets `"good_enough"` and `"cheapest_that_works"`.
- **Tier 1 (`Compact`):** Meets `"cheapest_that_works"` only.

---

## Quality Tiers by Task Type

| Model | Chat | Classification / Extraction | Summarisation | Code Generation | RAG / Q&A | Agentic / Multi-step | Primary Source |
| :--- | :---: | :---: | :---: | :---: | :---: | :---: | :--- |
| `gpt-4o` | 3 | 3 | 3 | 3 | 3 | 3 | [LMSYS Chatbot Arena](https://lmarena.ai/) |
| `gpt-4.1-mini` | 2 | 3 | 2 | 2 | 2 | 2 | [OpenAI GPT-4.1 Docs](https://platform.openai.com/docs/models) |
| `gpt-4.1-nano` | 1 | 2 | 2 | 1 | 1 | 1 | [OpenAI GPT-4.1 Docs](https://platform.openai.com/docs/models) |
| `claude-opus-4-1` | 3 | 3 | 3 | 3 | 3 | 3 | [Anthropic Models](https://docs.anthropic.com/en/docs/about-claude/models) |
| `claude-sonnet-4-5` | 3 | 3 | 3 | 3 | 3 | 3 | [SWE-bench Verified](https://www.swebench.com/) |
| `claude-haiku-3-5` | 2 | 2 | 2 | 1 | 2 | 1 | [Anthropic Models](https://docs.anthropic.com/en/docs/about-claude/models) |
| `gemini-2.5-pro` | 3 | 3 | 3 | 3 | 3 | 3 | [Google Gemini Models](https://ai.google.dev/gemini-api/docs/models) |
| `gemini-2.5-flash` | 2 | 3 | 2 | 2 | 2 | 2 | [Google Gemini Models](https://ai.google.dev/gemini-api/docs/models) |
| `gemini-2.5-flash-lite` | 1 | 2 | 2 | 1 | 1 | 1 | [Google Gemini Models](https://ai.google.dev/gemini-api/docs/models) |
| `mistral-large-latest` | 3 | 3 | 3 | 2 | 3 | 2 | [Mistral Models](https://docs.mistral.ai/getting-started/models/models_overview/) |
| `mistral-medium-latest` | 2 | 2 | 2 | 2 | 2 | 2 | [Mistral Models](https://docs.mistral.ai/getting-started/models/models_overview/) |
| `mistral-small-latest` | 1 | 2 | 2 | 1 | 1 | 1 | [Mistral Models](https://docs.mistral.ai/getting-started/models/models_overview/) |
| `deepseek-reasoner` | 3 | 3 | 3 | 3 | 3 | 3 | [DeepSeek R1 Paper](https://arxiv.org/abs/2501.12948) |
| `deepseek-chat` | 2 | 3 | 2 | 3 | 2 | 2 | [DeepSeek V3 Report](https://arxiv.org/abs/2412.19437) |
| `deepseek-r1-distill-llama-8b` | 1 | 1 | 1 | 1 | 1 | 1 | [DeepSeek R1 Paper](https://arxiv.org/abs/2501.12948) |
| `llama-3.3-70b-versatile` | 2 | 3 | 3 | 2 | 2 | 2 | [Meta Llama 3.3](https://www.llama.com/) |
| `meta-llama/llama-4-scout-17b-16e-instruct` | 2 | 2 | 2 | 1 | 2 | 1 | [Meta Llama 4](https://www.llama.com/) |
| `llama-3.1-8b-instant` | 1 | 2 | 1 | 1 | 1 | 1 | [Meta Llama 3.1](https://www.llama.com/) |

---

## Judgment Notes

1. **Classification & Extraction are forgiving:** Structured tagging, sentiment, and JSON extraction do not require frontier reasoning. Mid-tier models (`gpt-4.1-mini`, `gemini-2.5-flash`, `deepseek-chat`) score **3**, and compact models (`gpt-4.1-nano`, `gemini-2.5-flash-lite`, `llama-3.1-8b-instant`) score **2** so `"good_enough"` workloads can safely downgrade without hurting accuracy.
2. **Code Generation & Agentic Multi-Step are strict:** Tool-calling loops and multi-file code synthesis fail silently on 8B models. Compact models are capped at **1** for both tasks so `"good_enough"` never recommends an 8B model for coding or agents.
3. **Cross-provider parity:** `claude-sonnet-4-5` and `deepseek-chat` earn **3** on `code_generation` based on SWE-bench / LiveCodeBench parity, while `mistral-large-latest` is scored **2** on coding/agents to avoid over-recommending it over stronger coding specialists.
4. **Routing safety:** Confidence-based routing (40% easy real-time queries → `llama-3.1-8b-instant`) is explicitly disabled whenever `qualityRequirement === "must_stay_frontier"`.
