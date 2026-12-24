"use client";

import { Copy, Trash2 } from "lucide-react";
import type { InferredFieldName } from "@/lib/intake-schema";
import {
  getModelById,
  getModelsByProvider,
  PROVIDERS,
  TIER_LABELS,
  type ProviderId,
} from "@/lib/models";
import {
  QUALITY_REQUIREMENT_OPTIONS,
  TASK_TYPE_LABELS,
  TASK_TYPES,
  type QualityRequirement,
  type TaskType,
  type WorkloadLine,
} from "@/lib/workload-schema";

interface WorkloadLineCardProps {
  line: WorkloadLine;
  index: number;
  totalLines: number;
  inferredFields?: InferredFieldName[];
  onUpdate: (id: string, patch: Partial<WorkloadLine>) => void;
  onDuplicate: (id: string) => void;
  onRemove: (id: string) => void;
}

function InferredBadge({ show }: { show: boolean }) {
  if (!show) return null;
  return (
    <span className="ml-1.5 inline-flex items-center rounded bg-amber-100 px-1.5 py-0.5 text-[10px] font-semibold uppercase tracking-wide text-amber-900 ring-1 ring-amber-300">
      Inferred
    </span>
  );
}

function parseNonNegativeInt(raw: string, fallback: number, max: number): number {
  if (raw.trim() === "") return fallback;
  const parsed = Number.parseInt(raw, 10);
  if (Number.isNaN(parsed)) return fallback;
  return Math.min(max, Math.max(0, parsed));
}

function parsePositiveInt(raw: string, fallback: number, max: number): number {
  const val = parseNonNegativeInt(raw, fallback, max);
  return Math.max(1, val);
}

function parsePercent(raw: string, fallback: number): number {
  if (raw.trim() === "") return fallback;
  const parsed = Number.parseFloat(raw);
  if (Number.isNaN(parsed)) return fallback;
  return Math.min(100, Math.max(0, Math.round(parsed)));
}

function formatCompactTokens(tokens: number): string {
  if (tokens >= 1_000_000_000) {
    return `${(tokens / 1_000_000_000).toFixed(2)}B`;
  }
  if (tokens >= 1_000_000) {
    return `${(tokens / 1_000_000).toFixed(2)}M`;
  }
  if (tokens >= 1_000) {
    return `${(tokens / 1_000).toFixed(1)}K`;
  }
  return tokens.toLocaleString("en-US");
}

export function WorkloadLineCard({
  line,
  index,
  totalLines,
  inferredFields = [],
  onUpdate,
  onDuplicate,
  onRemove,
}: WorkloadLineCardProps) {
  const inferred = new Set(inferredFields);
  const providerModels = getModelsByProvider(line.providerId);
  const selectedModel = getModelById(line.modelId);
  const headingId = `workload-line-heading-${line.id}`;
  const monthlyInputTokens = line.requestsPerMonth * line.avgInputTokens;
  const monthlyOutputTokens = line.requestsPerMonth * line.avgOutputTokens;

  return (
    <section
      aria-labelledby={headingId}
      className="rounded-2xl border border-slate-200 bg-white p-4 shadow-sm sm:p-6"
    >
      <div className="flex flex-col gap-3 border-b border-slate-100 pb-4 sm:flex-row sm:items-center sm:justify-between">
        <div className="flex flex-1 flex-wrap items-center gap-2.5">
          <span
            id={headingId}
            className="inline-flex items-center rounded-full bg-emerald-50 px-2.5 py-1 text-xs font-semibold text-emerald-800 ring-1 ring-emerald-200"
          >
            Workload #{index + 1}
          </span>
          <div className="min-w-[200px] flex-1">
            <label htmlFor={`label-${line.id}`} className="sr-only">
              Workload #{index + 1} name
            </label>
            <input
              id={`label-${line.id}`}
              type="text"
              maxLength={80}
              value={line.label}
              onChange={(e) => onUpdate(line.id, { label: e.target.value })}
              placeholder="e.g. Support chat assistant"
              className="w-full rounded-lg border border-slate-300 bg-white px-3 py-2 text-sm font-medium text-slate-900 placeholder:text-slate-400 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-emerald-700"
            />
          </div>
        </div>

        <div className="flex items-center gap-2 self-end sm:self-auto">
          <button
            type="button"
            onClick={() => onDuplicate(line.id)}
            disabled={totalLines >= 25}
            aria-label={`Duplicate workload ${index + 1}`}
            className="inline-flex min-h-[40px] items-center gap-1.5 rounded-lg border border-slate-300 bg-white px-3 py-1.5 text-xs font-medium text-slate-700 transition hover:bg-slate-50 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-emerald-700 disabled:cursor-not-allowed disabled:opacity-50"
          >
            <Copy className="h-3.5 w-3.5" aria-hidden="true" />
            <span>Duplicate</span>
          </button>
          <button
            type="button"
            onClick={() => onRemove(line.id)}
            disabled={totalLines <= 1}
            aria-label={`Remove workload ${index + 1}`}
            className="inline-flex min-h-[40px] items-center gap-1.5 rounded-lg border border-slate-300 bg-white px-3 py-1.5 text-xs font-medium text-rose-700 transition hover:bg-rose-50 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-rose-700 disabled:cursor-not-allowed disabled:opacity-40"
          >
            <Trash2 className="h-3.5 w-3.5" aria-hidden="true" />
            <span>Remove</span>
          </button>
        </div>
      </div>

      {/* Provider, Model, Task Type */}
      <div className="mt-4 grid grid-cols-1 gap-4 md:grid-cols-3">
        <div>
          <label
            htmlFor={`provider-${line.id}`}
            className="block text-xs font-semibold uppercase tracking-wide text-slate-700"
          >
            Current Provider
            <InferredBadge show={inferred.has("providerId")} />
          </label>
          <select
            id={`provider-${line.id}`}
            value={line.providerId}
            onChange={(e) =>
              onUpdate(line.id, { providerId: e.target.value as ProviderId })
            }
            className="mt-1.5 block min-h-[44px] w-full rounded-lg border border-slate-300 bg-white px-3 py-2 text-sm text-slate-900 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-emerald-700"
          >
            {PROVIDERS.map((provider) => (
              <option key={provider.id} value={provider.id}>
                {provider.name}
              </option>
            ))}
          </select>
        </div>

        <div>
          <label
            htmlFor={`model-${line.id}`}
            className="block text-xs font-semibold uppercase tracking-wide text-slate-700"
          >
            Current Model
            <InferredBadge show={inferred.has("modelId")} />
          </label>
          <select
            id={`model-${line.id}`}
            value={line.modelId}
            onChange={(e) => onUpdate(line.id, { modelId: e.target.value })}
            className="mt-1.5 block min-h-[44px] w-full rounded-lg border border-slate-300 bg-white px-3 py-2 text-sm text-slate-900 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-emerald-700"
          >
            {providerModels.map((model) => (
              <option key={model.id} value={model.id}>
                {model.name} ({TIER_LABELS[model.tier]})
              </option>
            ))}
          </select>
          {selectedModel ? (
            <p className="mt-1 text-xs text-slate-600">
              {TIER_LABELS[selectedModel.tier]} ·{" "}
              {selectedModel.supportsPromptCaching
                ? "Prompt caching"
                : "No native cache"}{" "}
              ·{" "}
              {selectedModel.supportsBatch ? "Batch API" : "No batch API"}
            </p>
          ) : null}
        </div>

        <div>
          <label
            htmlFor={`task-${line.id}`}
            className="block text-xs font-semibold uppercase tracking-wide text-slate-700"
          >
            Task Type
            <InferredBadge show={inferred.has("taskType")} />
          </label>
          <select
            id={`task-${line.id}`}
            value={line.taskType}
            onChange={(e) =>
              onUpdate(line.id, { taskType: e.target.value as TaskType })
            }
            className="mt-1.5 block min-h-[44px] w-full rounded-lg border border-slate-300 bg-white px-3 py-2 text-sm text-slate-900 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-emerald-700"
          >
            {TASK_TYPES.map((task) => (
              <option key={task} value={task}>
                {TASK_TYPE_LABELS[task]}
              </option>
            ))}
          </select>
        </div>
      </div>

      {/* Volume & Token Counts */}
      <div className="mt-4 grid grid-cols-1 gap-4 sm:grid-cols-3">
        <div>
          <label
            htmlFor={`requests-${line.id}`}
            className="block text-xs font-semibold uppercase tracking-wide text-slate-700"
          >
            Requests / Month
            <InferredBadge show={inferred.has("requestsPerMonth")} />
          </label>
          <input
            id={`requests-${line.id}`}
            type="number"
            inputMode="numeric"
            min={1}
            max={1_000_000_000}
            value={line.requestsPerMonth}
            onChange={(e) =>
              onUpdate(line.id, {
                requestsPerMonth: parsePositiveInt(
                  e.target.value,
                  line.requestsPerMonth,
                  1_000_000_000
                ),
              })
            }
            className="mt-1.5 block min-h-[44px] w-full rounded-lg border border-slate-300 bg-white px-3 py-2 font-mono text-sm text-slate-900 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-emerald-700"
          />
        </div>

        <div>
          <label
            htmlFor={`input-tokens-${line.id}`}
            className="block text-xs font-semibold uppercase tracking-wide text-slate-700"
          >
            Avg Input Tokens / Req
            <InferredBadge show={inferred.has("avgInputTokens")} />
          </label>
          <input
            id={`input-tokens-${line.id}`}
            type="number"
            inputMode="numeric"
            min={1}
            max={2_000_000}
            value={line.avgInputTokens}
            onChange={(e) =>
              onUpdate(line.id, {
                avgInputTokens: parsePositiveInt(
                  e.target.value,
                  line.avgInputTokens,
                  2_000_000
                ),
              })
            }
            className="mt-1.5 block min-h-[44px] w-full rounded-lg border border-slate-300 bg-white px-3 py-2 font-mono text-sm text-slate-900 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-emerald-700"
          />
          <p className="mt-1 text-xs text-slate-600">
            {formatCompactTokens(monthlyInputTokens)} input tokens/mo
          </p>
        </div>

        <div>
          <label
            htmlFor={`output-tokens-${line.id}`}
            className="block text-xs font-semibold uppercase tracking-wide text-slate-700"
          >
            Avg Output Tokens / Req
            <InferredBadge show={inferred.has("avgOutputTokens")} />
          </label>
          <input
            id={`output-tokens-${line.id}`}
            type="number"
            inputMode="numeric"
            min={0}
            max={500_000}
            value={line.avgOutputTokens}
            onChange={(e) =>
              onUpdate(line.id, {
                avgOutputTokens: parseNonNegativeInt(
                  e.target.value,
                  line.avgOutputTokens,
                  500_000
                ),
              })
            }
            className="mt-1.5 block min-h-[44px] w-full rounded-lg border border-slate-300 bg-white px-3 py-2 font-mono text-sm text-slate-900 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-emerald-700"
          />
          <p className="mt-1 text-xs text-slate-600">
            {formatCompactTokens(monthlyOutputTokens)} output tokens/mo
          </p>
        </div>
      </div>

      {/* Quality Requirement */}
      <fieldset className="mt-5">
        <legend className="text-xs font-semibold uppercase tracking-wide text-slate-700">
          Quality Requirement
          <InferredBadge show={inferred.has("qualityRequirement")} />
        </legend>
        <div className="mt-2 grid grid-cols-1 gap-2.5 sm:grid-cols-3">
          {QUALITY_REQUIREMENT_OPTIONS.map((option) => {
            const checked = line.qualityRequirement === option.value;
            const inputId = `quality-${line.id}-${option.value}`;
            return (
              <label
                key={option.value}
                htmlFor={inputId}
                className={`flex cursor-pointer flex-col rounded-xl border p-3 transition focus-within:outline-2 focus-within:outline-offset-2 focus-within:outline-emerald-700 ${
                  checked
                    ? "border-emerald-700 bg-emerald-50/70 ring-1 ring-emerald-700"
                    : "border-slate-200 bg-slate-50/50 hover:border-slate-300"
                }`}
              >
                <span className="flex items-center gap-2 text-sm font-semibold text-slate-900">
                  <input
                    id={inputId}
                    type="radio"
                    name={`quality-${line.id}`}
                    value={option.value}
                    checked={checked}
                    onChange={() =>
                      onUpdate(line.id, {
                        qualityRequirement: option.value as QualityRequirement,
                      })
                    }
                    className="h-4 w-4 accent-emerald-700"
                  />
                  {option.label}
                </span>
                <span className="mt-1 pl-6 text-xs text-slate-600">
                  {option.description}
                </span>
              </label>
            );
          })}
        </div>
      </fieldset>

      {/* Caching & Batch Sliders */}
      <div className="mt-5 grid grid-cols-1 gap-4 rounded-xl bg-slate-50 p-3.5 sm:grid-cols-2 sm:p-4">
        <div>
          <div className="flex items-center justify-between gap-2">
            <label
              htmlFor={`prefix-${line.id}`}
              className="text-xs font-semibold uppercase tracking-wide text-slate-700"
            >
              Repeated Prefix Share (%)
              <InferredBadge show={inferred.has("repeatedPrefixShare")} />
            </label>
            <div className="flex items-center gap-1">
              <input
                id={`prefix-num-${line.id}`}
                type="number"
                inputMode="numeric"
                min={0}
                max={100}
                aria-label={`Repeated prefix share percentage for workload ${index + 1}`}
                value={line.repeatedPrefixShare}
                onChange={(e) =>
                  onUpdate(line.id, {
                    repeatedPrefixShare: parsePercent(
                      e.target.value,
                      line.repeatedPrefixShare
                    ),
                  })
                }
                className="w-16 rounded-md border border-slate-300 bg-white px-2 py-1 text-right font-mono text-xs font-semibold text-slate-900 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-emerald-700"
              />
              <span className="text-xs font-medium text-slate-600">%</span>
            </div>
          </div>
          <input
            id={`prefix-${line.id}`}
            type="range"
            min={0}
            max={100}
            step={5}
            value={line.repeatedPrefixShare}
            onChange={(e) =>
              onUpdate(line.id, {
                repeatedPrefixShare: parsePercent(
                  e.target.value,
                  line.repeatedPrefixShare
                ),
              })
            }
            className="mt-2.5 h-2 w-full cursor-pointer accent-emerald-700"
          />
          <p className="mt-1 text-xs text-slate-600">
            System prompt or shared context repeated across requests (prompt
            caching).
          </p>
        </div>

        <div>
          <div className="flex items-center justify-between gap-2">
            <label
              htmlFor={`batch-${line.id}`}
              className="text-xs font-semibold uppercase tracking-wide text-slate-700"
            >
              Batch-Eligible Share (%)
              <InferredBadge show={inferred.has("batchEligibleShare")} />
            </label>
            <div className="flex items-center gap-1">
              <input
                id={`batch-num-${line.id}`}
                type="number"
                inputMode="numeric"
                min={0}
                max={100}
                aria-label={`Batch-eligible share percentage for workload ${index + 1}`}
                value={line.batchEligibleShare}
                onChange={(e) =>
                  onUpdate(line.id, {
                    batchEligibleShare: parsePercent(
                      e.target.value,
                      line.batchEligibleShare
                    ),
                  })
                }
                className="w-16 rounded-md border border-slate-300 bg-white px-2 py-1 text-right font-mono text-xs font-semibold text-slate-900 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-emerald-700"
              />
              <span className="text-xs font-medium text-slate-600">%</span>
            </div>
          </div>
          <input
            id={`batch-${line.id}`}
            type="range"
            min={0}
            max={100}
            step={5}
            value={line.batchEligibleShare}
            onChange={(e) =>
              onUpdate(line.id, {
                batchEligibleShare: parsePercent(
                  e.target.value,
                  line.batchEligibleShare
                ),
              })
            }
            className="mt-2.5 h-2 w-full cursor-pointer accent-emerald-700"
          />
          <p className="mt-1 text-xs text-slate-600">
            Share of requests that can wait up to 24 hours for async batch
            pricing.
          </p>
        </div>
      </div>
    </section>
  );
}
