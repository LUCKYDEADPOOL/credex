# UNIT_ECONOMICS.md

## 1. Value of a Converted Meterline Customer
Assume Meterline sells committed-use LLM API capacity at a **20% discount off list price** while procuring wholesale/committed compute at ~**35% below list** (yielding a **15% gross margin on list spend**, or **18.75% gross margin on Meterline billed revenue**).

- **Target Customer Profile:** Series A/B team spending **$8,000/month** at list ($96,000/year).
- **After TokenTrim Optimization + Meterline 20%:** Suppose direct optimization cuts list spend by 40% to $4,800/mo, and Meterline's 20% committed discount brings their bill to **$3,840/month ($46,080/year ARR to Meterline)**.
- **Gross Margin:** At 18.75% gross margin on billed revenue, each customer generates **$720/month ($8,640/year)** in gross profit.
- **Retention Assumption:** 24-month average customer lifetime (12-month committed contract + 1x renewal) → **LTV = $17,280 gross profit**.

## 2. Customer Acquisition Cost (CAC) by GTM Channel
TokenTrim's variable cost per audit is near zero:
- **LLM intake cost:** ~$0.0015 per AI-parsed audit (and $0 for manual/example audits), hard-capped at $5/day.
- **Hosting / DB / Email:** ~$25/month fixed (Vercel Hobby/Pro + Supabase + Resend free tier) = <$0.05/report at 500 reports/month.

Estimated blended CAC across our 30-day $0-paid-budget channels:
- **Channel A (Show HN / Community Launches):** ~15 founder hours @ $100/hr = $1,500 amortized over 50 leads and 3 closed customers → **~$500 CAC**.
- **Channel B (Outbound Personalized `/r/[slug]` Audits):** 20 mins/lead → 100 leads = ~33 hours ($3,300) yielding 5 customers → **~$660 CAC**.
- **Channel C (Meterline Waitlist / Dashboard Cross-Sell):** Near-zero incremental CAC (**~$50/customer**).
- **Blended Target CAC:** **~$450–$600**, giving an **LTV:CAC ratio > 28:1** and **< 1 month payback period**.

## 3. Funnel Conversion Rates Needed for Profitability
Suppose TokenTrim generates **1,000 completed audits/month** (total tool + infra + LLM cost ~$150/month):
- **Audit → Email Saved Report:** **15%** = 150 saved reports/month.
- **Saved Report → High-Savings Qualified (`>$1,000/mo`):** **25%** = 37.5 qualified leads/month.
- **Qualified Lead → Call Booked:** **25%** = ~9.4 calls/month.
- **Call Booked → Paying Meterline Customer:** **25%** = **~2.35 new customers/month**.

Even if conversion drops by half (1 customer/month at $8,640/yr gross profit), the tool pays for its $150/month operating cost **57x over**.

## 4. Path to $1M ARR in 18 Months
At **$46,080 ARR per average customer**, reaching **$1,000,000 ARR** requires **~22 net active Meterline customers** (or ~26 gross wins assuming 15% annual logo churn).

For TokenTrim alone to drive 26 closed customers over 18 months (~1.45 customers/month) at a **1.5% end-to-end audit-to-customer conversion** (`15% email × 25% qualified × 40% call-to-close` or `15% × 30% × 33%`), TokenTrim needs **~100–120 qualified monthly audits** (roughly **1,800–2,200 total audits over 18 months**, or just **4–5 audits/day**). The bottleneck is not top-of-funnel volume—it is **credibility** (accurate pricing, non-double-counted math) and **internal Slack sharing** via `/r/[slug]`.
