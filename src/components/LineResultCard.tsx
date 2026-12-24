import { ArrowRight } from "lucide-react";
import type { LineCostResult } from "@/lib/cost-engine";
import { getProviderById } from "@/lib/models";

interface LineResultCardProps {
  result: LineCostResult;
  index: number;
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

export function LineResultCard({ result, index }: LineResultCardProps) {
  const currentProvider = getProviderById(result.currentModel.providerId);
  const recProvider = getProviderById(result.recommendedModel.providerId);
  const modelChanged = result.currentModel.id !== result.recommendedModel.id;

  return (
    <article
      aria-labelledby={`line-result-heading-${result.lineId}`}
      className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm sm:p-6"
    >
      {/* Header & headline numbers */}
      <div className="flex flex-col gap-3 border-b border-slate-100 pb-4 sm:flex-row sm:items-start sm:justify-between">
        <div>
          <div className="flex flex-wrap items-center gap-2">
            <span className="inline-flex items-center rounded-full bg-slate-100 px-2.5 py-0.5 text-xs font-semibold text-slate-700">
              Line #{index + 1}
            </span>
            <h4
              id={`line-result-heading-${result.lineId}`}
              className="text-base font-bold text-slate-900"
            >
              {result.label}
            </h4>
          </div>
          <p className="mt-1.5 text-sm text-slate-700">{result.reason}</p>
          {result.routingAssumedSplit ? (
            <p className="mt-1 text-xs text-slate-600">
              Routing split: {result.routingAssumedSplit}.
            </p>
          ) : null}
        </div>

        <div className="shrink-0 rounded-xl bg-emerald-50 px-4 py-2.5 text-left ring-1 ring-emerald-200 sm:text-right">
          <p className="text-[11px] font-semibold uppercase tracking-wide text-emerald-800">
            Total Monthly Savings
          </p>
          <p className="font-mono text-xl font-bold text-emerald-900">
            {formatUsd(result.monthlySavingsWithMeterline)}/mo
          </p>
          <p className="text-xs text-emerald-800">
            {formatUsd(result.monthlySavingsList)}/mo before Meterline 20%
          </p>
        </div>
      </div>

      {/* Current -> Recommended flow */}
      <div className="mt-4 grid grid-cols-1 items-center gap-3 rounded-xl bg-slate-50 p-3.5 sm:grid-cols-[1fr_auto_1fr] sm:p-4">
        <div>
          <p className="text-[11px] font-semibold uppercase tracking-wide text-slate-600">
            Current Setup
          </p>
          <p className="mt-0.5 text-sm font-semibold text-slate-900">
            {currentProvider?.name ?? result.currentModel.providerId} ·{" "}
            {result.currentModel.name}
          </p>
          <p className="font-mono text-sm font-bold text-slate-700">
            {formatUsd(result.currentMonthlyCost)}/mo
          </p>
        </div>

        <div className="flex items-center justify-center">
          <ArrowRight
            className="h-5 w-5 rotate-90 text-emerald-700 sm:rotate-0"
            aria-hidden="true"
          />
        </div>

        <div>
          <p className="text-[11px] font-semibold uppercase tracking-wide text-emerald-800">
            {modelChanged ? "Recommended Change" : "Optimized Same Model"}
          </p>
          <p className="mt-0.5 text-sm font-semibold text-slate-900">
            {recProvider?.name ?? result.recommendedModel.providerId} ·{" "}
            {result.recommendedModel.name}
          </p>
          <p className="font-mono text-sm font-bold text-emerald-800">
            {formatUsd(result.optimizedListMonthlyCost)}/mo list ·{" "}
            {formatUsd(result.finalWithMeterlineMonthlyCost)}/mo w/ Meterline
          </p>
        </div>
      </div>

      {/* Top 3 Model Options Comparison */}
      <div className="mt-5">
        <h5 className="text-xs font-semibold uppercase tracking-wide text-slate-700">
          Top 3 Eligible Model Options (Base List Rate)
        </h5>
        <div className="mt-2 overflow-x-auto rounded-xl border border-slate-200">
          <table className="w-full min-w-[520px] border-collapse text-left text-sm">
            <thead className="bg-slate-50 text-xs font-semibold uppercase tracking-wide text-slate-600">
              <tr>
                <th scope="col" className="px-3.5 py-2.5">
                  Model
                </th>
                <th scope="col" className="px-3.5 py-2.5">
                  Quality Tier
                </th>
                <th scope="col" className="px-3.5 py-2.5 text-right">
                  Base Cost/mo
                </th>
                <th scope="col" className="px-3.5 py-2.5">
                  Trade-off
                </th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-200 bg-white">
              {result.topOptions.map((opt, optIndex) => {
                const provider = getProviderById(
                  opt.providerId as Parameters<typeof getProviderById>[0]
                );
                const isRecommended = opt.modelId === result.recommendedModel.id;
                return (
                  <tr
                    key={opt.modelId}
                    className={isRecommended ? "bg-emerald-50/50" : undefined}
                  >
                    <td className="px-3.5 py-2.5 font-medium text-slate-900">
                      <div className="flex flex-wrap items-center gap-1.5">
                        <span>
                          {provider?.name ?? opt.providerId} · {opt.modelName}
                        </span>
                        {isRecommended && optIndex === 0 ? (
                          <span className="rounded bg-emerald-700 px-1.5 py-0.5 text-[10px] font-semibold uppercase tracking-wide text-white">
                            Best fit
                          </span>
                        ) : null}
                      </div>
                    </td>
                    <td className="px-3.5 py-2.5 text-xs font-medium text-slate-700">
                      {opt.tierLabel}
                    </td>
                    <td className="px-3.5 py-2.5 text-right font-mono font-semibold text-slate-900">
                      {formatUsd(opt.monthlyCost)}
                    </td>
                    <td className="px-3.5 py-2.5 text-xs text-slate-600">
                      {opt.tradeoff}
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
      </div>
    </article>
  );
}
