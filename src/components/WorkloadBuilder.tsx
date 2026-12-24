"use client";

import { Plus, RotateCcw } from "lucide-react";
import { usePersistedWorkload } from "@/lib/use-persisted-workload";
import { PlainEnglishIntake } from "./PlainEnglishIntake";
import { ResultsSection } from "./ResultsSection";
import { WorkloadLineCard } from "./WorkloadLineCard";

function formatNumber(n: number): string {
  return n.toLocaleString("en-US");
}

function formatTokens(tokens: number): string {
  if (tokens >= 1_000_000_000) {
    return `${(tokens / 1_000_000_000).toFixed(2)}B`;
  }
  if (tokens >= 1_000_000) {
    return `${(tokens / 1_000_000).toFixed(1)}M`;
  }
  if (tokens >= 1_000) {
    return `${(tokens / 1_000).toFixed(1)}K`;
  }
  return tokens.toLocaleString("en-US");
}

export function WorkloadBuilder() {
  const {
    lines,
    hydrated,
    addLine,
    duplicateLine,
    removeLine,
    updateLine,
    resetToExample,
    replaceLines,
  } = usePersistedWorkload();

  const totalRequests = lines.reduce(
    (sum, line) => sum + line.requestsPerMonth,
    0
  );
  const totalInputTokens = lines.reduce(
    (sum, line) => sum + line.requestsPerMonth * line.avgInputTokens,
    0
  );
  const totalOutputTokens = lines.reduce(
    (sum, line) => sum + line.requestsPerMonth * line.avgOutputTokens,
    0
  );

  return (
    <div className="space-y-6">
      <PlainEnglishIntake onApplyLines={replaceLines} />

      {/* Live workload summary bar */}
      <div
        aria-live="polite"
        className="grid grid-cols-1 gap-3 rounded-2xl border border-slate-200 bg-white p-4 shadow-sm sm:grid-cols-3 sm:p-5"
      >
        <div>
          <p className="text-xs font-semibold uppercase tracking-wide text-slate-600">
            Workload Lines
          </p>
          <p className="mt-1 font-mono text-xl font-bold text-slate-900">
            {lines.length}
            <span className="ml-1.5 text-xs font-normal text-slate-600">
              {hydrated ? "Saved locally" : "Loading…"}
            </span>
          </p>
        </div>
        <div>
          <p className="text-xs font-semibold uppercase tracking-wide text-slate-600">
            Monthly Requests
          </p>
          <p className="mt-1 font-mono text-xl font-bold text-slate-900">
            {formatNumber(totalRequests)}
          </p>
        </div>
        <div>
          <p className="text-xs font-semibold uppercase tracking-wide text-slate-600">
            Monthly Token Volume
          </p>
          <p className="mt-1 font-mono text-xl font-bold text-slate-900">
            {formatTokens(totalInputTokens)}{" "}
            <span className="text-xs font-normal text-slate-600">in</span> ·{" "}
            {formatTokens(totalOutputTokens)}{" "}
            <span className="text-xs font-normal text-slate-600">out</span>
          </p>
        </div>
      </div>

      {/* Action toolbar */}
      <div className="flex flex-wrap items-center justify-between gap-3">
        <h2 className="text-lg font-semibold text-slate-900">
          Your LLM Workload Lines
        </h2>
        <div className="flex flex-wrap items-center gap-2.5">
          <button
            type="button"
            onClick={resetToExample}
            className="inline-flex min-h-[44px] items-center gap-2 rounded-xl border border-slate-300 bg-white px-4 py-2 text-sm font-medium text-slate-700 transition hover:bg-slate-50 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-emerald-700"
          >
            <RotateCcw className="h-4 w-4" aria-hidden="true" />
            <span>Reset to example</span>
          </button>
          <button
            type="button"
            onClick={addLine}
            disabled={lines.length >= 25}
            className="inline-flex min-h-[44px] items-center gap-2 rounded-xl bg-emerald-700 px-4 py-2 text-sm font-semibold text-white shadow-sm transition hover:bg-emerald-800 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-emerald-700 disabled:cursor-not-allowed disabled:opacity-50"
          >
            <Plus className="h-4 w-4" aria-hidden="true" />
            <span>Add workload line</span>
          </button>
        </div>
      </div>

      {/* Workload cards */}
      <div className="space-y-4">
        {lines.map((line, index) => (
          <WorkloadLineCard
            key={line.id}
            line={line}
            index={index}
            totalLines={lines.length}
            onUpdate={updateLine}
            onDuplicate={duplicateLine}
            onRemove={removeLine}
          />
        ))}
      </div>

      <ResultsSection lines={lines} />
    </div>
  );
}
