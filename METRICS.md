# METRICS.md

TokenTrim is a **periodic, lead-generation diagnostic tool** that an engineering team runs 2–4 times a year (before renewals, after a billing spike, or when new models launch). Optimizing for Daily Active Users (DAU) would be the wrong metric and would encourage spammy notifications.

## 1. North Star Metric
**Qualified High-Savings Reports Saved (`>$1,000/mo` savings with email captured) per Week**

*Why:* This is the exact intersection of **real user value** (we found >= $12,000/year in verifiable, non-double-counted savings) and **Meterline business value** (teams with large enough inefficient workloads to justify committed-capacity contracts).

## 2. Three Input Metrics That Drive It
1. **Audit Completion Rate (`Results Rendered / Landing Page Visits`):** Measures whether visitors trust the intake UX (either plain-English AI extraction or the manual form) enough to finish entering their workload.
2. **Post-Results Email Capture Rate (`Saved Reports / Results Rendered`):** Measures whether the breakdown, lever chart, and top-3 comparison table are credible enough for an engineer to save and share internally.
3. **Share-to-Visit Viral Factor (`New Audits Referred from /r/[slug] / Total Saved Reports`):** Measures whether engineering leads actually paste their `/r/[slug]` link into Slack for their CTO or finance lead.

## 3. What We Would Instrument First
1. **`intake_submitted`** (mode: `ai` | `manual` | `fallback`, line count, latency ms)
2. **`results_viewed`** (total monthly spend, total savings, `savingsBand`: `minimal` | `moderate` | `high`)
3. **`report_saved`** (`signupType`: `save_report` | `price_drop_alert`, `wantsCall`: boolean, `slug`)
4. **`public_report_viewed`** (`slug`, `cta_clicked`: `audit_own_stack`)

*(All events exclude PII—no email or company name in analytics payloads.)*

## 4. What Number Would Make Us Change Direction
If **Post-Results Email Capture Rate** on `high` (`>$1,000/mo`) reports stays **below 5%** after 200 completed audits—or if **Call-Booked Rate** from saved high-savings reports is **below 5%**—that signals engineers either don't trust the benchmark/pricing assumptions or don't want a sales call. We would pivot the CTA from *"Book a Meterline call"* to a self-serve **1-click shadow-routing API key** so teams can verify savings on 5% of live traffic before talking to sales.
