import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { Suspense } from "react";
import { ArrowLeft, ShieldCheck } from "lucide-react";
import { LeverSavingsChart } from "@/components/LeverSavingsChart";
import { LineResultCard } from "@/components/LineResultCard";
import { getPublicReportBySlug } from "@/lib/db";

function formatUsd(amount: number): string {
  if (amount >= 1000) {
    return `$${Math.round(amount).toLocaleString("en-US")}`;
  }
  if (amount >= 10) {
    return `$${amount.toFixed(0)}`;
  }
  return `$${amount.toFixed(2)}`;
}

export async function generateMetadata({
  params,
}: {
  params: Promise<{ slug: string }>;
}): Promise<Metadata> {
  const { slug } = await params;
  const report = await getPublicReportBySlug(slug);

  if (!report) {
    return {
      title: "Report Not Found — TokenTrim by Meterline",
    };
  }

  const annualSavings = formatUsd(report.results.annualSavingsWithMeterline);
  const currentMonthly = formatUsd(report.results.currentMonthlyTotal);
  const optimizedMonthly = formatUsd(
    report.results.finalWithMeterlineMonthlyTotal
  );

  const title = `${annualSavings}/yr LLM Savings — TokenTrim Report`;
  const description = `Current: ${currentMonthly}/mo → Optimised: ${optimizedMonthly}/mo across ${report.workloadLines.length} LLM workload(s).`;
  const ogImageUrl = `/api/og/${encodeURIComponent(slug)}`;

  return {
    title,
    description,
    openGraph: {
      title,
      description,
      type: "article",
      images: [
        {
          url: ogImageUrl,
          width: 1200,
          height: 630,
          alt: title,
        },
      ],
    },
    twitter: {
      card: "summary_large_image",
      title,
      description,
      images: [ogImageUrl],
    },
  };
}

function ReportSkeleton() {
  return (
    <div className="space-y-6">
      <div className="h-16 w-2/3 animate-pulse rounded-xl bg-slate-200" />
      <div className="grid grid-cols-1 gap-4 sm:grid-cols-3">
        <div className="h-28 animate-pulse rounded-2xl bg-slate-200" />
        <div className="h-28 animate-pulse rounded-2xl bg-slate-200" />
        <div className="h-28 animate-pulse rounded-2xl bg-slate-200" />
      </div>
    </div>
  );
}

async function PublicReportContent({
  params,
}: {
  params: Promise<{ slug: string }>;
}) {
  const { slug } = await params;
  const report = await getPublicReportBySlug(slug);

  if (!report) {
    notFound();
  }

  const { results, workloadLines } = report;
  const totalRequests = workloadLines.reduce(
    (sum, line) => sum + line.requestsPerMonth,
    0
  );
  const pctSaved =
    results.currentMonthlyTotal > 0
      ? Math.round(
          (results.monthlySavingsWithMeterline / results.currentMonthlyTotal) *
            100
        )
      : 0;

  return (
    <>
      <div>
        <p className="text-xs font-semibold uppercase tracking-wide text-emerald-800">
          Shared Public Cost Report
        </p>
        <h1 className="mt-1 text-2xl font-bold tracking-tight text-slate-900 sm:text-3xl">
          {formatUsd(results.annualSavingsWithMeterline)}/yr Projected LLM Savings
        </h1>
        <p className="mt-1 text-sm text-slate-600">
          Covers {workloadLines.length}{" "}
          {workloadLines.length === 1 ? "workload" : "workloads"} (
          {totalRequests.toLocaleString("en-US")} requests/month). Generated{" "}
          {new Date(report.createdAt).toLocaleDateString("en-US", {
            year: "numeric",
            month: "short",
            day: "numeric",
          })}
          .
        </p>
      </div>

      {/* Headline Metrics */}
      <div className="grid grid-cols-1 gap-4 sm:grid-cols-3">
        <div className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm">
          <p className="text-xs font-semibold uppercase tracking-wide text-slate-600">
            Current Monthly Spend
          </p>
          <p className="mt-2 font-mono text-3xl font-bold text-slate-900">
            {formatUsd(results.currentMonthlyTotal)}
            <span className="text-sm font-normal text-slate-600">/mo</span>
          </p>
        </div>

        <div className="rounded-2xl border border-emerald-200 bg-emerald-50/70 p-5 shadow-sm">
          <p className="text-xs font-semibold uppercase tracking-wide text-emerald-900">
            Optimised Monthly Spend
          </p>
          <p className="mt-2 font-mono text-3xl font-bold text-emerald-900">
            {formatUsd(results.finalWithMeterlineMonthlyTotal)}
            <span className="text-sm font-normal text-emerald-800">/mo</span>
          </p>
          <p className="mt-1 text-xs text-emerald-900">
            {formatUsd(results.optimizedListMonthlyTotal)}/mo list · {pctSaved}%
            total reduction
          </p>
        </div>

        <div className="rounded-2xl border border-slate-900 bg-slate-900 p-5 text-white shadow-sm">
          <p className="text-xs font-semibold uppercase tracking-wide text-emerald-300">
            Projected Annual Savings
          </p>
          <p className="mt-2 font-mono text-3xl font-bold text-white">
            {formatUsd(results.annualSavingsWithMeterline)}
            <span className="text-sm font-normal text-slate-300">/yr</span>
          </p>
          <p className="mt-1 text-xs text-slate-300">
            {formatUsd(results.annualSavingsList)}/yr list + Meterline 20%
          </p>
        </div>
      </div>

      <LeverSavingsChart
        levers={results.levers}
        totalSavingsWithMeterline={results.monthlySavingsWithMeterline}
      />

      <div className="space-y-4">
        <h2 className="text-lg font-bold text-slate-900">
          Per-Workload Breakdown
        </h2>
        {results.lines.map((lineResult, index) => (
          <LineResultCard
            key={lineResult.lineId}
            result={lineResult}
            index={index}
          />
        ))}
      </div>
    </>
  );
}

export default function PublicReportPage({
  params,
}: {
  params: Promise<{ slug: string }>;
}) {
  return (
    <div className="flex min-h-screen flex-col bg-slate-50">
      <header className="border-b border-slate-200 bg-white">
        <div className="mx-auto flex max-w-5xl flex-wrap items-center justify-between gap-3 px-4 py-4 sm:px-6">
          <Link
            href="/"
            className="inline-flex items-center gap-2 text-sm font-bold text-slate-900 hover:text-emerald-800"
          >
            <span
              aria-hidden="true"
              className="flex h-8 w-8 items-center justify-center rounded-lg bg-emerald-700 font-mono text-sm font-bold text-white"
            >
              M
            </span>
            <span>TokenTrim by Meterline</span>
          </Link>

          <div className="flex items-center gap-2.5">
            <span className="inline-flex items-center gap-1.5 rounded-full bg-slate-100 px-3 py-1 text-xs font-medium text-slate-700">
              <ShieldCheck
                className="h-3.5 w-3.5 text-emerald-700"
                aria-hidden="true"
              />
              <span>Email &amp; company stripped</span>
            </span>
            <Link
              href="/"
              className="inline-flex min-h-[40px] items-center gap-1.5 rounded-xl bg-emerald-700 px-3.5 py-1.5 text-xs font-semibold text-white transition hover:bg-emerald-800"
            >
              <ArrowLeft className="h-3.5 w-3.5" aria-hidden="true" />
              <span>Audit your own stack</span>
            </Link>
          </div>
        </div>
      </header>

      <main className="mx-auto w-full max-w-5xl flex-1 space-y-6 px-4 py-8 sm:px-6 sm:py-10">
        <Suspense fallback={<ReportSkeleton />}>
          <PublicReportContent params={params} />
        </Suspense>
      </main>
    </div>
  );
}
