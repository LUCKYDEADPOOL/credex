"use client";

import { Bell, CalendarCheck, CheckCircle2, ShieldCheck } from "lucide-react";
import { useMemo } from "react";
import { evaluatePortfolio } from "@/lib/cost-engine";
import type { WorkloadLine } from "@/lib/workload-schema";
import { LeadCaptureForm } from "./LeadCaptureForm";
import { LeverSavingsChart } from "./LeverSavingsChart";
import { LineResultCard } from "./LineResultCard";

interface ResultsSectionProps {
  lines: WorkloadLine[];
}

function formatUsd(amount: number): string {
  if (amount >= 1000) {
    return `$${Math.round(amount).toLocaleString("en-US")}`;
  }
  if (amount >= 10) {
    return `$${amount.toFixed(0)}`;
  }
  return `$${amount.toFixed(2)}`;
}

export function ResultsSection({ lines }: ResultsSectionProps) {
  const portfolio = useMemo(() => evaluatePortfolio(lines), [lines]);
  const pctSaved =
    portfolio.currentMonthlyTotal > 0
      ? Math.round(
          (portfolio.monthlySavingsWithMeterline /
            portfolio.currentMonthlyTotal) *
            100
        )
      : 0;

  return (
    <section
      aria-labelledby="results-section-heading"
      className="space-y-6 pt-4"
    >
      <div className="flex flex-col gap-1 sm:flex-row sm:items-end sm:justify-between">
        <div>
          <h2
            id="results-section-heading"
            className="text-xl font-bold tracking-tight text-slate-900 sm:text-2xl"
          >
            Instant Cost Breakdown
          </h2>
          <p className="mt-1 text-xs text-slate-600 sm:text-sm">
            Deterministic math from published per-token rates. Zero AI
            guessing.
          </p>
        </div>
        <span className="inline-flex items-center gap-1.5 self-start rounded-full bg-slate-100 px-3 py-1 text-xs font-medium text-slate-700 sm:self-auto">
          <ShieldCheck
            className="h-3.5 w-3.5 text-emerald-700"
            aria-hidden="true"
          />
          <span>Non-double-counting waterfall</span>
        </span>
      </div>

      {/* Headline Metrics */}
      <div className="grid grid-cols-1 gap-4 sm:grid-cols-3">
        <div className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm">
          <p className="text-xs font-semibold uppercase tracking-wide text-slate-600">
            Current Monthly Spend
          </p>
          <p className="mt-2 font-mono text-3xl font-bold text-slate-900">
            {formatUsd(portfolio.currentMonthlyTotal)}
            <span className="text-sm font-normal text-slate-600">/mo</span>
          </p>
          <p className="mt-1 text-xs text-slate-600">
            {formatUsd(portfolio.currentMonthlyTotal * 12)}/yr at list rates
          </p>
        </div>

        <div className="rounded-2xl border border-emerald-200 bg-emerald-50/70 p-5 shadow-sm">
          <p className="text-xs font-semibold uppercase tracking-wide text-emerald-900">
            Optimised Monthly Spend
          </p>
          <p className="mt-2 font-mono text-3xl font-bold text-emerald-900">
            {formatUsd(portfolio.finalWithMeterlineMonthlyTotal)}
            <span className="text-sm font-normal text-emerald-800">/mo</span>
          </p>
          <p className="mt-1 text-xs text-emerald-900">
            {formatUsd(portfolio.optimizedListMonthlyTotal)}/mo list ·{" "}
            {pctSaved}% total reduction
          </p>
        </div>

        <div className="rounded-2xl border border-slate-900 bg-slate-900 p-5 text-white shadow-sm">
          <p className="text-xs font-semibold uppercase tracking-wide text-emerald-300">
            Projected Annual Savings
          </p>
          <p className="mt-2 font-mono text-3xl font-bold text-white">
            {formatUsd(portfolio.annualSavingsWithMeterline)}
            <span className="text-sm font-normal text-slate-300">/yr</span>
          </p>
          <p className="mt-1 text-xs text-slate-300">
            {formatUsd(portfolio.annualSavingsList)}/yr list + Meterline 20%
          </p>
        </div>
      </div>

      {/* Lever-order transparency strip */}
      <div className="rounded-xl border border-slate-200 bg-slate-100/80 px-4 py-3 text-xs text-slate-700">
        <span className="font-semibold text-slate-900">Lever order: </span>
        1. Model downgrade → 2. Async batching → 3. Prompt caching (on retained
        model only) → 4. Confidence routing → 5. Meterline 20% committed
        capacity. Each step applies only to remaining spend so savings are never
        double-counted.
      </div>

      {/* Conditional Honest CTA */}
      {portfolio.savingsBand === "high" ? (
        <div
          id="meterline-cta"
          className="flex flex-col gap-4 rounded-2xl border-2 border-emerald-700 bg-emerald-950 p-5 text-white shadow-sm sm:flex-row sm:items-center sm:justify-between sm:p-6"
        >
          <div className="space-y-1">
            <span className="inline-flex items-center gap-1.5 rounded-full bg-emerald-800 px-2.5 py-0.5 text-[11px] font-semibold uppercase tracking-wide text-emerald-100">
              <CalendarCheck className="h-3.5 w-3.5" aria-hidden="true" />
              High-Savings Workload (&gt;$1,000/mo)
            </span>
            <h3 className="text-lg font-bold text-white">
              Capture {formatUsd(portfolio.annualSavingsWithMeterline)}/yr with
              Meterline Committed Capacity
            </h3>
            <p className="text-sm text-emerald-100">
              {portfolio.honestSummary}
            </p>
          </div>
          <a
            href="#lead-capture-anchor"
            className="inline-flex min-h-[44px] shrink-0 items-center justify-center rounded-xl bg-white px-5 py-2.5 text-sm font-bold text-emerald-950 transition hover:bg-emerald-50 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-white"
          >
            Save report &amp; book Meterline call
          </a>
        </div>
      ) : portfolio.savingsBand === "minimal" ? (
        <div
          id="meterline-cta"
          className="flex flex-col gap-4 rounded-2xl border border-amber-300 bg-amber-50 p-5 text-slate-900 shadow-sm sm:flex-row sm:items-center sm:justify-between sm:p-6"
        >
          <div className="space-y-1">
            <span className="inline-flex items-center gap-1.5 rounded-full bg-amber-100 px-2.5 py-0.5 text-[11px] font-semibold uppercase tracking-wide text-amber-900 ring-1 ring-amber-300">
              <CheckCircle2 className="h-3.5 w-3.5" aria-hidden="true" />
              Already Cost-Efficient (&lt;$50/mo)
            </span>
            <h3 className="text-base font-bold text-slate-900">
              Your stack is already lean — we won&apos;t invent savings
            </h3>
            <p className="text-sm text-slate-700">{portfolio.honestSummary}</p>
          </div>
          <a
            href="#lead-capture-anchor"
            className="inline-flex min-h-[44px] shrink-0 items-center justify-center gap-2 rounded-xl border border-slate-900 bg-slate-900 px-4 py-2.5 text-sm font-semibold text-white transition hover:bg-slate-800 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-slate-900"
          >
            <Bell className="h-4 w-4" aria-hidden="true" />
            <span>Tell me when prices drop for my stack</span>
          </a>
        </div>
      ) : (
        <div
          id="meterline-cta"
          className="flex flex-col gap-4 rounded-2xl border border-emerald-200 bg-white p-5 shadow-sm sm:flex-row sm:items-center sm:justify-between sm:p-6"
        >
          <div className="space-y-1">
            <h3 className="text-base font-bold text-slate-900">
              Save {formatUsd(portfolio.monthlySavingsWithMeterline)}/mo across{" "}
              {portfolio.lines.length}{" "}
              {portfolio.lines.length === 1 ? "workload" : "workloads"}
            </h3>
            <p className="text-sm text-slate-600">{portfolio.honestSummary}</p>
          </div>
          <a
            href="#lead-capture-anchor"
            className="inline-flex min-h-[44px] shrink-0 items-center justify-center rounded-xl bg-emerald-700 px-4 py-2.5 text-sm font-semibold text-white transition hover:bg-emerald-800 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-emerald-700"
          >
            Save &amp; share report
          </a>
        </div>
      )}

      {/* Lever Contribution Chart */}
      <LeverSavingsChart
        levers={portfolio.levers}
        totalSavingsWithMeterline={portfolio.monthlySavingsWithMeterline}
      />

      {/* Per-Line Breakdowns */}
      <div className="space-y-4">
        <h3 className="text-lg font-bold text-slate-900">
          Per-Workload Breakdown
        </h3>
        {portfolio.lines.map((lineResult, index) => (
          <LineResultCard
            key={lineResult.lineId}
            result={lineResult}
            index={index}
          />
        ))}
      </div>

      {/* Post-Results Lead Capture (No Login Gate) */}
      <LeadCaptureForm lines={lines} savingsBand={portfolio.savingsBand} />
    </section>
  );
}
