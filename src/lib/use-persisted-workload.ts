"use client";

import { useCallback, useEffect, useState } from "react";
import { getModelsByProvider, type ProviderId } from "./models";
import {
  createBlankWorkloadLine,
  DEFAULT_WORKLOAD_LINES,
  type WorkloadLine,
  workloadListSchema,
} from "./workload-schema";

const STORAGE_KEY = "meterline.workload.v1";

function cloneDefaults(): WorkloadLine[] {
  return DEFAULT_WORKLOAD_LINES.map((line) => ({ ...line }));
}

function generateId(): string {
  if (typeof crypto !== "undefined" && typeof crypto.randomUUID === "function") {
    return crypto.randomUUID();
  }
  return `line-${Date.now()}-${Math.random().toString(36).slice(2, 8)}`;
}

export function usePersistedWorkload() {
  const [lines, setLines] = useState<WorkloadLine[]>(cloneDefaults);
  const [hydrated, setHydrated] = useState(false);

  useEffect(() => {
    try {
      const raw = window.localStorage.getItem(STORAGE_KEY);
      if (raw) {
        const parsedJson: unknown = JSON.parse(raw);
        const result = workloadListSchema.safeParse(parsedJson);
        if (result.success) {
          setLines(result.data);
        } else {
          window.localStorage.removeItem(STORAGE_KEY);
        }
      }
    } catch {
      // Ignore storage/parse errors and keep default workload lines
    } finally {
      setHydrated(true);
    }
  }, []);

  useEffect(() => {
    if (!hydrated) return;
    try {
      window.localStorage.setItem(STORAGE_KEY, JSON.stringify(lines));
    } catch {
      // Ignore quota errors in restricted browsing modes
    }
  }, [lines, hydrated]);

  const addLine = useCallback(() => {
    setLines((prev) => {
      if (prev.length >= 25) return prev;
      return [...prev, createBlankWorkloadLine("openai")];
    });
  }, []);

  const duplicateLine = useCallback((id: string) => {
    setLines((prev) => {
      if (prev.length >= 25) return prev;
      const idx = prev.findIndex((item) => item.id === id);
      if (idx === -1) return prev;
      const source = prev[idx];
      const copy: WorkloadLine = {
        ...source,
        id: generateId(),
        label: source.label ? `${source.label} (copy)` : "",
      };
      const next = [...prev];
      next.splice(idx + 1, 0, copy);
      return next;
    });
  }, []);

  const removeLine = useCallback((id: string) => {
    setLines((prev) => {
      if (prev.length <= 1) return prev;
      return prev.filter((item) => item.id !== id);
    });
  }, []);

  const updateLine = useCallback(
    (id: string, patch: Partial<WorkloadLine>) => {
      setLines((prev) =>
        prev.map((item) => {
          if (item.id !== id) return item;
          const next: WorkloadLine = { ...item, ...patch };
          if (patch.providerId && patch.providerId !== item.providerId) {
            const validModels = getModelsByProvider(
              patch.providerId as ProviderId
            );
            const stillValid = validModels.some((m) => m.id === next.modelId);
            if (!stillValid && validModels.length > 0) {
              next.modelId = validModels[0].id;
            }
          }
          return next;
        })
      );
    },
    []
  );

  const resetToExample = useCallback(() => {
    const defaults = cloneDefaults();
    setLines(defaults);
    try {
      window.localStorage.setItem(STORAGE_KEY, JSON.stringify(defaults));
    } catch {
      // Ignore storage errors
    }
  }, []);

  return {
    lines,
    hydrated,
    addLine,
    duplicateLine,
    removeLine,
    updateLine,
    resetToExample,
  };
}
