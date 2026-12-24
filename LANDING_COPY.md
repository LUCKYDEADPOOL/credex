# LANDING_COPY.md

## Hero
- **Headline (7 words):** Stop overpaying for frontier LLM tokens.
- **Subheadline (20 words):** Describe your AI workloads in plain English and get an instant, auditable breakdown of model, caching, batch, and routing savings.
- **Primary CTA:** Audit my LLM spend (free, no login)

---

## Social Proof *(MOCKED — for layout & positioning)*
> **[MOCKED]** "We were sending 200k nightly ticket-tagging jobs to a frontier model. TokenTrim showed us a $1,420/month downgrade + batch path in 30 seconds." — *VP Engineering, Series A DevTools SaaS (Mocked Testimonial)*

> **[MOCKED]** Trusted by teams auditing **420M+ monthly tokens** across OpenAI, Anthropic, Gemini, Mistral, DeepSeek, and Groq.

---

## FAQ

### 1. Is my data stored?
No login is required to run an audit, and your workload inputs stay in your browser's `localStorage` by default. Data is only saved to our Postgres database if you explicitly submit your email to save or share a report—and even then, your email address and company name are stored separately and stripped from public share links (`/r/[slug]`).

### 2. How accurate is this?
Every dollar figure is calculated deterministically from published per-1M-token list prices, cache read/write multipliers, and batch discounts documented in `PRICING_SOURCES.md`. We never let an AI guess dollar savings, and we apply optimization levers sequentially so overlapping discounts (like caching on a replaced model) are never double-counted.

### 3. Why do you use AI only for plain-English intake?
Estimating token counts and task types from memory is tedious, so an LLM converts your plain-English description into editable fields—clearly flagging anything it inferred. Once you review those numbers, AI steps out completely and deterministic code computes your costs.

### 4. What if my stack is already optimized?
We won't invent savings. If your total potential savings are under $50/month, TokenTrim tells you honestly that your setup is already lean and offers a simple alert if providers drop prices on your models.

### 5. What is Meterline's 20% committed-capacity discount?
Meterline sells committed-use API capacity at a flat 20% discount off list rates and operates a smart routing gateway. Our results chart separates direct list-price optimizations (downgrade, batch, caching, routing) from Meterline's additional 20% discount so you can evaluate both independently.
