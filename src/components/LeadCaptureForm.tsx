"use client";

import { Check, Copy, Mail, Send } from "lucide-react";
import { useState } from "react";
import type { SavingsBand } from "@/lib/cost-engine";
import {
  SPEND_BAND_LABELS,
  SPEND_BANDS,
  type SpendBand,
} from "@/lib/lead-schema";
import type { WorkloadLine } from "@/lib/workload-schema";

interface LeadCaptureFormProps {
  lines: WorkloadLine[];
  savingsBand: SavingsBand;
}

interface SaveSuccessResponse {
  ok: true;
  slug: string;
  reportPath: string;
  reportUrl: string;
  storageMode: "supabase" | "dev_memory";
  emailMode: "resend" | "dev_logged";
  emailSent: boolean;
}

interface SaveErrorResponse {
  ok: false;
  message?: string;
}

export function LeadCaptureForm({ lines, savingsBand }: LeadCaptureFormProps) {
  const isMinimal = savingsBand === "minimal";
  const isHigh = savingsBand === "high";

  const [email, setEmail] = useState("");
  const [companyName, setCompanyName] = useState("");
  const [role, setRole] = useState("");
  const [spendBand, setSpendBand] = useState<SpendBand | "">("");
  const [wantsCall, setWantsCall] = useState(isHigh);
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [saved, setSaved] = useState<SaveSuccessResponse | null>(null);
  const [copied, setCopied] = useState(false);

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    if (submitting) return;
    setError(null);
    setSubmitting(true);

    try {
      const res = await fetch("/api/leads", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          email: email.trim(),
          companyName: companyName.trim(),
          role: role.trim(),
          spendBand: spendBand || undefined,
          signupType: isMinimal ? "price_drop_alert" : "save_report",
          wantsCall: isMinimal ? false : wantsCall,
          workloadLines: lines,
        }),
      });

      const payload = (await res.json()) as
        | SaveSuccessResponse
        | SaveErrorResponse;

      if (!res.ok || !payload.ok) {
        setError(
          "message" in payload && payload.message
            ? payload.message
            : "Could not save your report. Please try again."
        );
        return;
      }

      setSaved(payload);
    } catch {
      setError("Network error while saving report. Please try again.");
    } finally {
      setSubmitting(false);
    }
  }

  async function handleCopyLink() {
    if (!saved) return;
    try {
      await navigator.clipboard.writeText(saved.reportUrl);
      setCopied(true);
      setTimeout(() => setCopied(false), 2000);
    } catch {
      // Clipboard API unavailable in restricted contexts
    }
  }

  return (
    <section
      id="lead-capture-anchor"
      aria-labelledby="lead-capture-heading"
      className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm sm:p-6"
    >
      <div className="max-w-2xl">
        <h3
          id="lead-capture-heading"
          className="flex items-center gap-2 text-lg font-bold text-slate-900"
        >
          <Mail className="h-5 w-5 text-emerald-700" aria-hidden="true" />
          <span>
            {isMinimal
              ? "Tell me when prices drop for my stack"
              : "Save & email your cost report"}
          </span>
        </h3>
        <p className="mt-1 text-sm text-slate-600">
          {isMinimal
            ? "We'll save your baseline workload and email you only if a provider cuts rates on your models."
            : "Get a permanent public link to share with your team. Your email and company name are stripped from the public URL."}
        </p>
      </div>

      {saved ? (
        <div
          role="status"
          className="mt-5 space-y-3 rounded-xl border border-emerald-200 bg-emerald-50 p-4"
        >
          <div className="flex items-center gap-2 text-sm font-bold text-emerald-900">
            <Check className="h-4 w-4 text-emerald-700" aria-hidden="true" />
            <span>
              {isMinimal
                ? "Subscribed to price-drop alerts & report saved!"
                : "Report saved!"}
            </span>
          </div>
          <p className="text-xs text-emerald-900">
            {saved.emailSent
              ? `We emailed your report link to ${email}.`
              : "Email delivery is running in local dev mode (logged on server). You can use your link below right away:"}
          </p>
          <div className="flex flex-wrap items-center gap-2">
            <code className="rounded-lg border border-emerald-200 bg-white px-3 py-2 font-mono text-xs text-slate-900">
              {saved.reportUrl}
            </code>
            <button
              type="button"
              onClick={handleCopyLink}
              className="inline-flex min-h-[40px] items-center gap-1.5 rounded-lg border border-emerald-700 bg-white px-3 py-1.5 text-xs font-semibold text-emerald-900 hover:bg-emerald-100 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-emerald-700"
            >
              <Copy className="h-3.5 w-3.5" aria-hidden="true" />
              <span>{copied ? "Copied!" : "Copy link"}</span>
            </button>
          </div>
        </div>
      ) : (
        <form onSubmit={handleSubmit} className="mt-5 space-y-4">
          <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
            <div>
              <label
                htmlFor="lead-email"
                className="block text-xs font-semibold uppercase tracking-wide text-slate-700"
              >
                Work Email <span className="text-rose-700">*</span>
              </label>
              <input
                id="lead-email"
                type="email"
                required
                maxLength={254}
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                placeholder="you@company.com"
                className="mt-1.5 block min-h-[44px] w-full rounded-lg border border-slate-300 bg-white px-3 py-2 text-sm text-slate-900 placeholder:text-slate-400 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-emerald-700"
              />
            </div>

            <div>
              <label
                htmlFor="lead-company"
                className="block text-xs font-semibold uppercase tracking-wide text-slate-700"
              >
                Company Name (optional)
              </label>
              <input
                id="lead-company"
                type="text"
                maxLength={100}
                value={companyName}
                onChange={(e) => setCompanyName(e.target.value)}
                placeholder="Acme AI"
                className="mt-1.5 block min-h-[44px] w-full rounded-lg border border-slate-300 bg-white px-3 py-2 text-sm text-slate-900 placeholder:text-slate-400 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-emerald-700"
              />
            </div>

            <div>
              <label
                htmlFor="lead-role"
                className="block text-xs font-semibold uppercase tracking-wide text-slate-700"
              >
                Role (optional)
              </label>
              <input
                id="lead-role"
                type="text"
                maxLength={80}
                value={role}
                onChange={(e) => setRole(e.target.value)}
                placeholder="CTO / Staff Engineer / Founder"
                className="mt-1.5 block min-h-[44px] w-full rounded-lg border border-slate-300 bg-white px-3 py-2 text-sm text-slate-900 placeholder:text-slate-400 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-emerald-700"
              />
            </div>

            <div>
              <label
                htmlFor="lead-spend-band"
                className="block text-xs font-semibold uppercase tracking-wide text-slate-700"
              >
                Monthly LLM Spend Band (optional)
              </label>
              <select
                id="lead-spend-band"
                value={spendBand}
                onChange={(e) => setSpendBand(e.target.value as SpendBand | "")}
                className="mt-1.5 block min-h-[44px] w-full rounded-lg border border-slate-300 bg-white px-3 py-2 text-sm text-slate-900 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-emerald-700"
              >
                <option value="">Prefer not to say</option>
                {SPEND_BANDS.map((band) => (
                  <option key={band} value={band}>
                    {SPEND_BAND_LABELS[band]}
                  </option>
                ))}
              </select>
            </div>
          </div>

          {!isMinimal ? (
            <label className="flex cursor-pointer items-center gap-2.5 text-sm text-slate-800">
              <input
                type="checkbox"
                checked={wantsCall}
                onChange={(e) => setWantsCall(e.target.checked)}
                className="h-4 w-4 rounded accent-emerald-700"
              />
              <span>
                Offer me a 15-minute Meterline committed-capacity review call
                {isHigh ? " (recommended for >$1,000/mo savings)" : ""}
              </span>
            </label>
          ) : null}

          {error ? (
            <p
              role="alert"
              className="rounded-lg border border-rose-200 bg-rose-50 px-3 py-2 text-sm text-rose-800"
            >
              {error}
            </p>
          ) : null}

          <button
            type="submit"
            disabled={submitting}
            className="inline-flex min-h-[44px] items-center gap-2 rounded-xl bg-emerald-700 px-5 py-2.5 text-sm font-semibold text-white shadow-sm transition hover:bg-emerald-800 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-emerald-700 disabled:cursor-not-allowed disabled:opacity-50"
          >
            <Send className="h-4 w-4" aria-hidden="true" />
            <span>
              {submitting
                ? "Saving report…"
                : isMinimal
                  ? "Notify me on price drops"
                  : "Email me my saved report"}
            </span>
          </button>
        </form>
      )}
    </section>
  );
}
