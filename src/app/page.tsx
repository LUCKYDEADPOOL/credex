import { WorkloadBuilder } from "@/components/WorkloadBuilder";

export default function HomePage() {
  return (
    <div className="flex min-h-screen flex-col">
      <header className="border-b border-slate-200 bg-white">
        <div className="mx-auto flex max-w-5xl items-center justify-between px-4 py-4 sm:px-6">
          <div className="flex items-center gap-2.5">
            <span
              aria-hidden="true"
              className="flex h-8 w-8 items-center justify-center rounded-lg bg-emerald-700 font-mono text-sm font-bold text-white"
            >
              M
            </span>
            <div>
              <span className="text-sm font-bold tracking-tight text-slate-900">
                TokenTrim
              </span>
              <span className="ml-1.5 text-xs font-medium text-slate-600">
                by Meterline
              </span>
            </div>
          </div>
          <span className="rounded-full bg-emerald-50 px-3 py-1 text-xs font-semibold text-emerald-800 ring-1 ring-emerald-200">
            No login required
          </span>
        </div>
      </header>

      <main className="mx-auto w-full max-w-5xl flex-1 px-4 py-8 sm:px-6 sm:py-10">
        <div className="mb-8 max-w-2xl">
          <h1 className="text-2xl font-bold tracking-tight text-slate-900 sm:text-3xl">
            Stop overpaying for frontier LLM tokens
          </h1>
          <p className="mt-2 text-sm leading-relaxed text-slate-600 sm:text-base">
            Add each LLM workload below—chat, classification, RAG, or nightly
            batch jobs—to model your current usage across 6 providers. Your
            entries auto-save in your browser.
          </p>
        </div>

        <WorkloadBuilder />
      </main>

      <footer className="border-t border-slate-200 bg-white">
        <div className="mx-auto max-w-5xl px-4 py-5 text-xs text-slate-600 sm:px-6">
          TokenTrim by Meterline · Component 1: Multi-line Workload Input
        </div>
      </footer>
    </div>
  );
}
