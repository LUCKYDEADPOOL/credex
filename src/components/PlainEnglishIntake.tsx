"use client";

import { AlertCircle, Check, Sparkles, X } from "lucide-react";
import { useState } from "react";
import {
  INTAKE_MAX_CHARS,
  type ExtractedDraftLine,
  type InferredFieldName,
} from "@/lib/intake-schema";
import { getModelsByProvider, type ProviderId } from "@/lib/models";
import type { WorkloadLine } from "@/lib/workload-schema";
import { WorkloadLineCard } from "./WorkloadLineCard";

interface PlainEnglishIntakeProps {
  onApplyLines: (lines: WorkloadLine[]) => void;
}

const EXAMPLE_WORKLOADS: ReadonlyArray<{ label: string; text: string }> = [
  {
    label: "Support bot + nightly tagger",
    text: "We run a support bot on GPT-4-class models, about 40k chats a month with a long system prompt, and a nightly job on Claude Sonnet that tags 200k tickets.",
  },
  {
    label: "Code review + RAG docs",
    text: "Internal PR code review assistant on Claude Opus 4.1 (12,000 reviews/month, ~3500 input tokens, 900 output tokens) plus a RAG knowledge base Q&A bot on GPT-4o handling 60k queries/month.",
  },
  {
    label: "High-volume feedback classifier",
    text: "We classify 500k customer reviews every month using Gemini 2.5 Pro. Most reviews are ~400 tokens and we just need a short JSON sentiment label; overnight batching is fine.",
  },
];

interface ApiErrorPayload {
  fallback?: boolean;
  message?: string;
}

interface ApiSuccessPayload {
  ok: true;
  provider: string;
  lines: ExtractedDraftLine[];
  notes: string | null;
}

function generateDraftId(): string {
  if (typeof crypto !== "undefined" && typeof crypto.randomUUID === "function") {
    return crypto.randomUUID();
  }
  return `draft-${Date.now()}-${Math.random().toString(36).slice(2, 8)}`;
}

export function PlainEnglishIntake({ onApplyLines }: PlainEnglishIntakeProps) {
  const [aiOff, setAiOff] = useState(false);
  const [description, setDescription] = useState("");
  const [loading, setLoading] = useState(false);
  const [fallbackMessage, setFallbackMessage] = useState<string | null>(null);
  const [draftLines, setDraftLines] = useState<ExtractedDraftLine[] | null>(
    null
  );
  const [draftNotes, setDraftNotes] = useState<string | null>(null);

  async function handleExtract() {
    if (aiOff || loading) return;
    const trimmed = description.trim();
    if (trimmed.length < 10) {
      setFallbackMessage(
        "Please enter at least 10 characters describing your workload, or use the manual form below."
      );
      return;
    }

    setLoading(true);
    setFallbackMessage(null);

    try {
      const res = await fetch("/api/parse-workload", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ description: trimmed }),
      });

      const payload = (await res.json()) as ApiSuccessPayload | ApiErrorPayload;

      if (!res.ok || !("ok" in payload) || !payload.ok) {
        const msg =
          "message" in payload && payload.message
            ? payload.message
            : "Could not parse workload automatically. Please use the manual form below.";
        setFallbackMessage(msg);
        setDraftLines(null);
        return;
      }

      setDraftLines(payload.lines);
      setDraftNotes(payload.notes);
    } catch {
      setFallbackMessage(
        "Network error while contacting AI intake. Please enter or edit your workload manually below."
      );
      setDraftLines(null);
    } finally {
      setLoading(false);
    }
  }

  function handleUpdateDraft(id: string, patch: Partial<WorkloadLine>) {
    setDraftLines((prev) => {
      if (!prev) return prev;
      const editedKeys = Object.keys(patch) as InferredFieldName[];
      return prev.map((item) => {
        if (item.id !== id) return item;
        const next: ExtractedDraftLine = {
          ...item,
          ...patch,
          inferredFields: item.inferredFields.filter(
            (field) => !editedKeys.includes(field)
          ),
        };
        if (patch.providerId && patch.providerId !== item.providerId) {
          const validModels = getModelsByProvider(
            patch.providerId as ProviderId
          );
          if (
            validModels.length > 0 &&
            !validModels.some((m) => m.id === next.modelId)
          ) {
            next.modelId = validModels[0].id;
          }
        }
        return next;
      });
    });
  }

  function handleDuplicateDraft(id: string) {
    setDraftLines((prev) => {
      if (!prev || prev.length >= 10) return prev;
      const idx = prev.findIndex((item) => item.id === id);
      if (idx === -1) return prev;
      const source = prev[idx];
      const copy: ExtractedDraftLine = {
        ...source,
        id: generateDraftId(),
        label: source.label ? `${source.label} (copy)` : "",
      };
      const next = [...prev];
      next.splice(idx + 1, 0, copy);
      return next;
    });
  }

  function handleRemoveDraft(id: string) {
    setDraftLines((prev) => {
      if (!prev || prev.length <= 1) return prev;
      return prev.filter((item) => item.id !== id);
    });
  }

  function handleConfirmApply() {
    if (!draftLines || draftLines.length === 0) return;
    const cleanLines: WorkloadLine[] = draftLines.map((draft) => ({
      id: draft.id,
      label: draft.label,
      providerId: draft.providerId,
      modelId: draft.modelId,
      requestsPerMonth: draft.requestsPerMonth,
      avgInputTokens: draft.avgInputTokens,
      avgOutputTokens: draft.avgOutputTokens,
      taskType: draft.taskType,
      qualityRequirement: draft.qualityRequirement,
      repeatedPrefixShare: draft.repeatedPrefixShare,
      batchEligibleShare: draft.batchEligibleShare,
    }));
    onApplyLines(cleanLines);
    setDraftLines(null);
    setDraftNotes(null);
    setFallbackMessage(null);
  }

  function handleDiscardDraft() {
    setDraftLines(null);
    setDraftNotes(null);
  }

  return (
    <section
      aria-labelledby="plain-english-intake-heading"
      className="rounded-2xl border border-slate-200 bg-white p-4 shadow-sm sm:p-6"
    >
      <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
        <div>
          <h2
            id="plain-english-intake-heading"
            className="flex items-center gap-2 text-base font-semibold text-slate-900 sm:text-lg"
          >
            <Sparkles
              className="h-4 w-4 text-emerald-700"
              aria-hidden="true"
            />
            <span>Describe your workload in plain English</span>
          </h2>
          <p className="mt-1 text-xs text-slate-600 sm:text-sm">
            Skip estimating token counts by hand. AI extracts structured lines
            for you to review and edit before any cost math runs.
          </p>
        </div>

        <button
          type="button"
          role="switch"
          aria-checked={aiOff}
          onClick={() => {
            setAiOff((prev) => !prev);
            setFallbackMessage(null);
          }}
          className="inline-flex min-h-[40px] shrink-0 items-center gap-2 self-start rounded-full border border-slate-300 bg-slate-50 px-3 py-1.5 text-xs font-medium text-slate-800 transition hover:bg-slate-100 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-emerald-700 sm:self-auto"
        >
          <span
            aria-hidden="true"
            className={`inline-block h-2.5 w-2.5 rounded-full ${
              aiOff ? "bg-slate-400" : "bg-emerald-600"
            }`}
          />
          <span>{aiOff ? "AI off (manual only)" : "AI intake: On"}</span>
        </button>
      </div>

      {aiOff ? (
        <p className="mt-4 rounded-xl border border-slate-200 bg-slate-50 px-4 py-3 text-sm text-slate-700">
          Manual-only mode is active. Add or edit your workload lines directly
          below.
        </p>
      ) : (
        <div className="mt-4 space-y-3">
          <div className="flex flex-wrap items-center gap-2">
            <span className="text-xs font-medium text-slate-600">
              Try an example:
            </span>
            {EXAMPLE_WORKLOADS.map((example) => (
              <button
                key={example.label}
                type="button"
                onClick={() => {
                  setDescription(example.text);
                  setFallbackMessage(null);
                }}
                className="min-h-[36px] rounded-full border border-slate-200 bg-slate-50 px-3 py-1 text-xs font-medium text-slate-700 transition hover:border-emerald-300 hover:bg-emerald-50 hover:text-emerald-900 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-emerald-700"
              >
                {example.label}
              </button>
            ))}
          </div>

          <div>
            <label htmlFor="plain-english-textarea" className="sr-only">
              Plain-English workload description
            </label>
            <textarea
              id="plain-english-textarea"
              rows={3}
              maxLength={INTAKE_MAX_CHARS}
              value={description}
              onChange={(e) => setDescription(e.target.value)}
              placeholder='e.g. "We run a support bot on GPT-4-class models, about 40k chats a month, long system prompt, and a nightly job that tags 200k tickets."'
              className="w-full rounded-xl border border-slate-300 bg-white px-3.5 py-2.5 text-sm text-slate-900 placeholder:text-slate-400 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-emerald-700"
            />
            <div className="mt-1.5 flex flex-wrap items-center justify-between gap-2">
              <span className="text-xs text-slate-600">
                {description.length.toLocaleString("en-US")} /{" "}
                {INTAKE_MAX_CHARS.toLocaleString("en-US")} characters
              </span>
              <button
                type="button"
                onClick={handleExtract}
                disabled={loading || description.trim().length === 0}
                className="inline-flex min-h-[44px] items-center gap-2 rounded-xl bg-emerald-700 px-4 py-2 text-sm font-semibold text-white shadow-sm transition hover:bg-emerald-800 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-emerald-700 disabled:cursor-not-allowed disabled:opacity-50"
              >
                <Sparkles className="h-4 w-4" aria-hidden="true" />
                <span>
                  {loading ? "Extracting workloads…" : "Extract workloads"}
                </span>
              </button>
            </div>
          </div>
        </div>
      )}

      {fallbackMessage ? (
        <div
          role="alert"
          className="mt-4 flex items-start gap-2.5 rounded-xl border border-amber-300 bg-amber-50 px-4 py-3 text-sm text-amber-950"
        >
          <AlertCircle
            className="mt-0.5 h-4 w-4 shrink-0 text-amber-700"
            aria-hidden="true"
          />
          <p>{fallbackMessage}</p>
        </div>
      ) : null}

      {draftLines ? (
        <div
          aria-live="polite"
          className="mt-5 space-y-4 rounded-2xl border-2 border-emerald-200 bg-emerald-50/40 p-4 sm:p-5"
        >
          <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
            <div>
              <h3 className="text-sm font-bold text-slate-900 sm:text-base">
                Review &amp; edit extracted workloads ({draftLines.length})
              </h3>
              <p className="mt-0.5 text-xs text-slate-700">
                Fields marked{" "}
                <span className="inline-flex items-center rounded bg-amber-100 px-1.5 py-0.5 text-[10px] font-semibold uppercase tracking-wide text-amber-900 ring-1 ring-amber-300">
                  Inferred
                </span>{" "}
                were estimated by AI. Edit anything below before applying.
              </p>
              {draftNotes ? (
                <p className="mt-1 text-xs italic text-slate-600">
                  Note: {draftNotes}
                </p>
              ) : null}
            </div>
            <div className="flex flex-wrap items-center gap-2">
              <button
                type="button"
                onClick={handleDiscardDraft}
                className="inline-flex min-h-[40px] items-center gap-1.5 rounded-lg border border-slate-300 bg-white px-3 py-1.5 text-xs font-medium text-slate-700 hover:bg-slate-50 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-emerald-700"
              >
                <X className="h-3.5 w-3.5" aria-hidden="true" />
                <span>Discard</span>
              </button>
              <button
                type="button"
                onClick={handleConfirmApply}
                className="inline-flex min-h-[40px] items-center gap-1.5 rounded-lg bg-emerald-700 px-3.5 py-1.5 text-xs font-semibold text-white hover:bg-emerald-800 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-emerald-700"
              >
                <Check className="h-3.5 w-3.5" aria-hidden="true" />
                <span>Apply to workload form</span>
              </button>
            </div>
          </div>

          <div className="space-y-3">
            {draftLines.map((line, index) => (
              <div key={line.id} className="space-y-1.5">
                {line.reasoning ? (
                  <p className="text-xs text-slate-600">
                    Assumption for #{index + 1}: {line.reasoning}
                  </p>
                ) : null}
                <WorkloadLineCard
                  line={line}
                  index={index}
                  totalLines={draftLines.length}
                  inferredFields={line.inferredFields}
                  onUpdate={handleUpdateDraft}
                  onDuplicate={handleDuplicateDraft}
                  onRemove={handleRemoveDraft}
                />
              </div>
            ))}
          </div>
        </div>
      ) : null}
    </section>
  );
}
