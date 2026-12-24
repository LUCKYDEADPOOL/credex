# GTM.md — Go-To-Market Plan (TokenTrim by Meterline)

## 1. Exact Target User
**VP of Engineering / Founding Engineer at a Seed to Series B B2B SaaS company (10–80 employees)** that shipped an AI feature (support copilot, document extraction, or workflow agent) 3–12 months ago and now spends **$2,000–$25,000/month** on OpenAI or Anthropic APIs.

## 2. The Moment They Need This Tool
Their finance lead or founder forwards the monthly OpenAI/Anthropic invoice in Slack with *"Why did our AI bill jump 45% this month?"* Nobody has time to benchmark 18 models across six providers, calculate prompt-caching ROI, or untangle batch pricing. They search Google or Hacker News for *"reduce OpenAI API cost"*, *"GPT-4o cheaper alternative"*, or *"LLM cost calculator"*.

## 3. Where They Spend Time Online
- **Hacker News (`news.ycombinator.com`):** Especially Show HN threads on LLM infrastructure, inference pricing, and post-mortems.
- **Newsletters:** *Latent Space* (swyx), *Ben's Bites*, *TLDR AI*, and *Pragmatic Engineer*.
- **Discord / Slack Communities:** Latent Space Discord, MLOps Community Slack, LangChain / LlamaIndex Discords, and YC Founder Slack channels.
- **X (Twitter) Lists:** Infra/AI engineering practitioners following `@swyx`, `@karpathy`, `@simonw`, and `@ArtificialAnlys`.

## 4. First 100 Users in 30 Days ($0 Paid Budget)
1. **Days 1–7 — "Show HN" + Interactive Benchmark Thread:** Publish a transparent breakdown of how we audited a real 240k-req/month SaaS workload (40k chat + 200k nightly tagging) and cut spend by 68% without double-counting caching. Link directly to TokenTrim with pre-loaded example workloads. (Target: 40–50 visitors/signups).
2. **Days 8–18 — Open-Source Pricing Repo & Newsletter Pitches:** Open-source the `PRICING_SOURCES.md` + deterministic cost-engine TypeScript package as a tiny reference repo and pitch a 2-sentence blurb to *TLDR AI* and *Latent Space* community links. (Target: 25–30 users).
3. **Days 19–30 — Direct Founder/Eng-Lead Audits (20 outbound DMs):** Find 20 teams on X/Discord who publicly complained about token bills or launched AI wrappers, run a sample audit for their public use case, and DM them a PII-free `/r/[slug]` share link. (Target: 25–30 users).

## 5. One Distribution Channel Only Meterline Could Use
**Meterline's Existing Routing Gateway Logs & Committed-Capacity Prospects:** Every team that hits Meterline's API waitlist or asks for a custom enterprise quote can run TokenTrim as a **self-serve pre-qualification step**. Even better, Meterline can embed a 1-click *"Audit your last 30 days of gateway traffic"* link inside its developer dashboard—turning every existing Meterline trial user into a shareable `/r/[slug]` case study in their company Slack.

## 6. What Good Week-1 Numbers Look Like
- **300+ completed audits** (users viewing the results breakdown).
- **45+ saved reports** (~15% email capture rate on users who see >$50/mo savings).
- **10+ high-savings leads (>$1,000/mo savings)** requesting a Meterline committed-capacity call.
- **20+ shared `/r/[slug]` links** opened by a second teammate (viral internal Slack loop).
