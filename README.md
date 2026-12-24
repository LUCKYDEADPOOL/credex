# TokenTrim by Meterline — LLM Cost Optimizer

TokenTrim by Meterline is a free, no-login LLM cost audit web app built for engineering leads and founders running production AI workloads across multiple providers. Visitors describe their workload in plain English (or enter lines manually) to get a deterministic, non-double-counted savings breakdown across model downgrades, async batching, prompt caching, confidence routing, and Meterline's 20% committed-capacity discount.

**Deployed URL:** `https://your-vercel-deployment.vercel.app` *(update after deploying)*  
**Demo Video (60–90s):** `https://your-loom-or-youtube-link` *(update after recording)*

---

## Screenshots

- **Workload Input & Plain-English Intake:** `![Workload Input](docs/screenshots/01-workload-input.png)`
- **Instant Breakdown & Lever Waterfall Chart:** `![Results Breakdown](docs/screenshots/02-results-breakdown.png)`
- **Public Shareable Report (`/r/[slug]`) & OG Preview:** `![Public Report](docs/screenshots/03-public-report.png)`

---

## Quick Start

### 1. Install & Run Locally

```bash
npm install
cp .env.example .env.local
npm run dev
```

Open `http://localhost:3000`. The app works out of the box without any API keys (AI intake falls back cleanly to the manual form, DB saves in memory in dev, and emails log to the server console).

### 2. Run Verification Checks

```bash
npm run lint
npm run typecheck
npm test
npm run build
```

### 3. Deploy (Vercel)

1. Push this repository to GitHub (`main`).
2. Import the repo in Vercel and set the environment variables below.
3. Run `supabase/schema.sql` in your Supabase SQL Editor.

### Environment Variables

| Variable | Required | Purpose |
| :--- | :--- | :--- |
| `OPENAI_API_KEY` or `GEMINI_API_KEY` | Optional (server-only) | Powers `/api/parse-workload` plain-English extraction |
| `DAILY_LLM_SPEND_CAP_USD` | Optional (default `5.00`) | Hard UTC daily spend cap on LLM intake |
| `AI_INTAKE_ENABLED` | Optional (default `true`) | Kill-switch to force manual-only intake |
| `SUPABASE_URL` | Production | Supabase project URL for `reports` & `leads` |
| `SUPABASE_SERVICE_ROLE_KEY` | Production (server-only) | Service key for inserting reports and leads |
| `RESEND_API_KEY` | Production (server-only) | Sends transactional report links |
| `EMAIL_FROM` | Optional | Sender address for Resend emails |
| `NEXT_PUBLIC_APP_URL` | Production | Canonical origin for email links & OG tags |

---

## Decisions (5 Key Trade-Offs)

1. **Deterministic waterfall math over LLM-generated recommendations:** LLMs hallucinate pricing and double-count overlapping discounts. Keeping the LLM strictly in `/api/parse-workload` (with Zod validation) and running all cost math in `src/lib/cost-engine.ts` makes every dollar auditable and unit-testable.
2. **Sequential lever ordering (downgrade → batch → caching → routing → Meterline 20%):** Applying caching before a model downgrade would credit cache savings from an expensive model you just replaced. Evaluating caching only on the retained/recommended model and scaling by non-batch traffic prevents inflated savings.
3. **Separate `reports` and `leads` tables in Postgres:** Storing public workload/results snapshots in `reports` and PII (`email`, `company_name`, `role`) in `leads` guarantees `/r/[slug]` can never accidentally leak private contact details.
4. **Zero-dependency SVG/HTML progress bars instead of a heavy chart library:** Skipping `recharts` or `chart.js` keeps the client bundle small for mobile Lighthouse Performance >= 85 while remaining keyboard- and screen-reader-accessible.
5. **`useSyncExternalStore` for `localStorage` persistence:** Avoids React 19 `react-hooks/set-state-in-effect` lint errors, eliminates SSR hydration mismatches, and syncs workload edits across browser tabs automatically.
