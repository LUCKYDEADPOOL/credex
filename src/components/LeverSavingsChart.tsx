import type { LeverBreakdown } from "@/lib/cost-engine";

interface LeverSavingsChartProps {
  levers: LeverBreakdown;
  totalSavingsWithMeterline: number;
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

const DIRECT_LEVERS: ReadonlyArray<{
  key: keyof LeverBreakdown;
  label: string;
  description: string;
  barClass: string;
}> = [
  {
    key: "downgrade",
    label: "1. Model downgrade",
    description: "Cheapest model meeting your task quality bar",
    barClass: "bg-emerald-600",
  },
  {
    key: "batch",
    label: "2. Async batching",
    description: "50% off batch-eligible share (<=24h SLA)",
    barClass: "bg-teal-600",
  },
  {
    key: "caching",
    label: "3. Prompt caching",
    description: "Evaluated on retained model only (no double-counting)",
    barClass: "bg-cyan-600",
  },
  {
    key: "routing",
    label: "4. Confidence routing",
    description: "40% easy real-time queries routed to compact model",
    barClass: "bg-sky-600",
  },
];

export function LeverSavingsChart({
  levers,
  totalSavingsWithMeterline,
}: LeverSavingsChartProps) {
  const maxBar = Math.max(
    1,
    levers.downgrade,
    levers.batch,
    levers.caching,
    levers.routing,
    levers.meterline
  );

  const renderRow = (
    label: string,
    description: string,
    amount: number,
    barClass: string
  ) => {
    const widthPct = Math.min(100, Math.round((amount / maxBar) * 100));
    const sharePct =
      totalSavingsWithMeterline > 0
        ? Math.round((amount / totalSavingsWithMeterline) * 100)
        : 0;

    return (
      <div key={label} className="space-y-1.5">
        <div className="flex flex-wrap items-baseline justify-between gap-2">
          <div>
            <span className="text-sm font-semibold text-slate-900">
              {label}
            </span>
            <span className="ml-2 text-xs text-slate-600">{description}</span>
          </div>
          <div className="font-mono text-sm font-bold text-slate-900">
            {formatUsd(amount)}/mo
            <span className="ml-1.5 text-xs font-normal text-slate-600">
              ({sharePct}%)
            </span>
          </div>
        </div>
        <div
          className="h-3 w-full overflow-hidden rounded-full bg-slate-100"
          role="progressbar"
          aria-label={`${label} monthly savings`}
          aria-valuenow={Math.round(amount)}
          aria-valuemin={0}
          aria-valuemax={Math.round(maxBar)}
        >
          <div
            className={`h-full rounded-full transition-all duration-300 ${barClass}`}
            style={{ width: `${amount > 0 ? Math.max(3, widthPct) : 0}%` }}
          />
        </div>
      </div>
    );
  };

  return (
    <section
      aria-labelledby="lever-chart-heading"
      className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm sm:p-6"
    >
      <div className="flex flex-col gap-1 border-b border-slate-100 pb-4 sm:flex-row sm:items-center sm:justify-between">
        <div>
          <h3
            id="lever-chart-heading"
            className="text-base font-bold text-slate-900 sm:text-lg"
          >
            Monthly Savings by Optimization Lever
          </h3>
          <p className="text-xs text-slate-600">
            Sequential waterfall math: each lever applies only to remaining
            spend from the step above.
          </p>
        </div>
      </div>

      <div className="mt-4 space-y-4">
        {DIRECT_LEVERS.map((item) =>
          renderRow(
            item.label,
            item.description,
            levers[item.key],
            item.barClass
          )
        )}

        <div className="border-t border-dashed border-slate-300 pt-4">
          <div className="mb-2 flex items-center gap-2">
            <span className="rounded-full bg-slate-900 px-2.5 py-0.5 text-[10px] font-semibold uppercase tracking-wide text-white">
              Committed Capacity
            </span>
            <span className="text-xs text-slate-600">
              Additional discount on top of optimized list spend
            </span>
          </div>
          {renderRow(
            "5. Meterline 20% committed capacity",
            "Flat 20% off remaining list spend",
            levers.meterline,
            "bg-slate-900"
          )}
        </div>
      </div>
    </section>
  );
}
