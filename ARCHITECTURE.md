# ARCHITECTURE.md — TokenTrim by Meterline

## 1. System Diagram

```mermaid
flowchart LR
  U[Cold Visitor Browser] -->|Plain-English text <= 2000 chars| API_LLM[/POST /api/parse-workload/]
  API_LLM -->|IP rate limit + $5/day guard| LLM[OpenAI / Gemini JSON Mode]
  LLM -->|Strict Zod validation| U
  API_LLM -.->|Timeout / Cap / Invalid JSON| FB[Manual Form Fallback]
  U -->|Reviewed workload lines| CE[Deterministic Cost Engine]
  CE -->|Instant breakdown + chart| U
  U -->|Post-results email form| API_LEAD[/POST /api/leads/]
  API_LEAD -->|Recompute + strip PII| DB[(Supabase Postgres: reports + leads)]
  API_LEAD -->|Report URL| EMAIL[Resend Transactional Email]
  U -->|Share /r/slug| PUB[/GET /r/slug + OG Image/]
  DB -->|Public-only row| PUB
```

---

## 2. End-to-End Data Flow

1. **Cold Arrival & Persistence:** Visitor lands on `/` with zero login required. Multi-line workload state persists in `localStorage` (`meterline.workload.v1`) via `useSyncExternalStore` and `workloadListSchema`.
2. **Plain-English Intake (Only LLM Call):** Submitting text to `POST /api/parse-workload` runs input length validation (`<= 2,000` chars), per-IP rate limiting, and the `$5.00/day` UTC spend cap before calling OpenAI (`gpt-4o-mini`) or Gemini (`gemini-2.5-flash`) with `temperature: 0.1`. Output is validated with `parseAndValidateIntakeJson()`, and users review/edit `Inferred`-badged fields before applying them.
3. **Deterministic Cost Engine:** `evaluatePortfolio()` (`src/lib/cost-engine.ts`) runs purely in TypeScript with zero LLM calls, applying levers sequentially (`downgrade -> batch -> caching -> routing -> Meterline 20%`) so savings are never double-counted.
4. **Lead Capture & Storage:** Submitting the post-results form hits `POST /api/leads` (rate-limited at 5 req/min and 20 req/day per IP). The server recomputes `evaluatePortfolio()` deterministically, writes public-safe workload/results JSON to `reports` and PII (`email`, `company_name`, `role`, `spend_band`) to `leads` in Supabase Postgres (`supabase/schema.sql`), and sends the report URL via Resend (`src/lib/email.ts`).

---

## 3. Stack Justification

- **Next.js (App Router) + TypeScript:** Single codebase for SSR/static landing page, server-only API routes (zero secret leakage), and dynamic `/r/[slug]` + Open Graph image routes.
- **Tailwind CSS + Zero Chart Dependencies:** Keeps mobile bundle lean for Lighthouse Performance >= 85 while delivering WCAG AA contrast and responsive accessible controls.
- **Supabase Postgres (PostgREST over HTTPS `fetch`):** Requires no heavy ORM or connection pooler in serverless functions, cleanly separates `reports` (public) from `leads` (PII), and falls back to an in-memory store in local dev when env vars are unset.
- **Resend (HTTPS `fetch`):** Zero-SDK transactional email with clean local-dev logging fallback when `RESEND_API_KEY` is absent.

---

## 4. LLM Cost, Latency & Abuse Controls

- **Bounded Input & Output:** Client and server enforce `INTAKE_MAX_CHARS = 2000`; LLM requests cap `max_tokens: 1200` and `AbortSignal.timeout(12_000)` (12s hard timeout).
- **Per-IP Rate Limiting (`src/lib/rate-limit.ts`):**
  - `/api/parse-workload`: 8 requests/minute and 40 requests/day per IP (`429` + `Retry-After`).
  - `/api/leads`: 5 requests/minute and 20 requests/day per IP (`429` + `Retry-After`).
- **Hard Daily Spend Cap (`<= $5.00/day`):** Before each LLM call, `canSpendEstimatedCost($0.005)` checks accumulated UTC daily spend against `min(DAILY_LLM_SPEND_CAP_USD, 5.00)`.
- **What happens when the cap is hit:** `/api/parse-workload` immediately returns HTTP `429` with `{ ok: false, fallback: true, reason: "daily_cap", message: "..." }`. The UI displays a non-blocking alert and keeps the manual workload form and deterministic cost engine 100% operational.

---

## 5. Scaling to 10,000 Reports / Day

1. **Distributed Rate Limiting & Spend Counter:** Move `src/lib/rate-limit.ts` from in-memory `Map` state to **Upstash Redis** (`INCR` + `EXPIRE`) so limits and the `$5/day` spend cap are atomic across all serverless instances.
2. **Async Email Queue:** Offload `sendReportEmail()` from the `/api/leads` request path to a background queue (e.g., Upstash QStash or Supabase Edge Function) so DB save latency stays `< 80ms`.
3. **Public Report Caching:** Serve `/r/[slug]` with immutable CDN caching (`Cache-Control: public, s-maxage=86400, stale-while-revalidate=604800`) since saved report snapshots are immutable.
4. **Database Indexing & Read Replicas:** Partition or archive `reports` older than 12 months and route `/r/[slug]` reads to a Postgres read replica.
