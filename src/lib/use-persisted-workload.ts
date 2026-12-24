"use client";

import { useCallback, useSyncExternalStore } from "react";
import { getModelsByProvider, type ProviderId } from "./models";
import {
  createBlankWorkloadLine,
  DEFAULT_WORKLOAD_LINES,
  type WorkloadLine,
  workloadListSchema,
} from "./workload-schema";

const STORAGE_KEY = "meterline.workload.v1";
const CHANGE_EVENT = "meterline-workload-change";

const SERVER_SNAPSHOT: WorkloadLine[] = DEFAULT_WORKLOAD_LINES.map((line) => ({
  ...line,
}));

let cachedRaw: string | null = null;
let cachedSnapshot: WorkloadLine[] = SERVER_SNAPSHOT;

function generateId(): string {
  if (typeof crypto !== "undefined" && typeof crypto.randomUUID === "function") {
    return crypto.randomUUID();
  }
  return `line-${Date.now()}-${Math.random().toString(36).slice(2, 8)}`;
}

function getSnapshot(): WorkloadLine[] {
  if (typeof window === "undefined") return SERVER_SNAPSHOT;
  try {
    const raw = window.localStorage.getItem(STORAGE_KEY);
    if (raw === null) {
      cachedRaw = null;
      cachedSnapshot = SERVER_SNAPSHOT;
      return cachedSnapshot;
    }
    if (raw === cachedRaw) {
      return cachedSnapshot;
    }
    const parsedJson: unknown = JSON.parse(raw);
    const result = workloadListSchema.safeParse(parsedJson);
    if (result.success) {
      cachedRaw = raw;
      cachedSnapshot = result.data;
      return cachedSnapshot;
    }
    window.localStorage.removeItem(STORAGE_KEY);
  } catch {
    // Ignore storage/parse errors and fall back to defaults
  }
  cachedRaw = null;
  cachedSnapshot = SERVER_SNAPSHOT;
  return cachedSnapshot;
}

function getServerSnapshot(): WorkloadLine[] {
  return SERVER_SNAPSHOT;
}

function subscribe(callback: () => void): () => void {
  if (typeof window === "undefined") return () => {};
  const onStorage = (e: StorageEvent) => {
    if (e.key === null || e.key === STORAGE_KEY) {
      callback();
    }
  };
  window.addEventListener("storage", onStorage);
  window.addEventListener(CHANGE_EVENT, callback);
  return () => {
    window.removeEventListener("storage", onStorage);
    window.removeEventListener(CHANGE_EVENT, callback);
  };
}

function writeWorkload(next: WorkloadLine[]): void {
  const serialized = JSON.stringify(next);
  cachedRaw = serialized;
  cachedSnapshot = next;
  try {
    window.localStorage.setItem(STORAGE_KEY, serialized);
  } catch {
    // Ignore quota errors in restricted browsing modes
  }
  window.dispatchEvent(new Event(CHANGE_EVENT));
}

const emptySubscribe = () => () => {};

export function usePersistedWorkload() {
  const lines = useSyncExternalStore(subscribe, getSnapshot, getServerSnapshot);
  const hydrated = useSyncExternalStore(
    emptySubscribe,
    () => true,
    () => false
  );

  const addLine = useCallback(() => {
    const prev = getSnapshot();
    if (prev.length >= 25) return;
    writeWorkload([...prev, createBlankWorkloadLine("openai")]);
  }, []);

  const duplicateLine = useCallback((id: string) => {
    const prev = getSnapshot();
    if (prev.length >= 25) return;
    const idx = prev.findIndex((item) => item.id === id);
    if (idx === -1) return;
    const source = prev[idx];
    const copy: WorkloadLine = {
      ...source,
      id: generateId(),
      label: source.label ? `${source.label} (copy)` : "",
    };
    const next = [...prev];
    next.splice(idx + 1, 0, copy);
    writeWorkload(next);
  }, []);

  const removeLine = useCallback((id: string) => {
    const prev = getSnapshot();
    if (prev.length <= 1) return;
    writeWorkload(prev.filter((item) => item.id !== id));
  }, []);

  const updateLine = useCallback(
    (id: string, patch: Partial<WorkloadLine>) => {
      const prev = getSnapshot();
      const next = prev.map((item) => {
        if (item.id !== id) return item;
        const updated: WorkloadLine = { ...item, ...patch };
        if (patch.providerId && patch.providerId !== item.providerId) {
          const validModels = getModelsByProvider(
            patch.providerId as ProviderId
          );
          const stillValid = validModels.some((m) => m.id === updated.modelId);
          if (!stillValid && validModels.length > 0) {
            updated.modelId = validModels[0].id;
          }
        }
        return updated;
      });
      writeWorkload(next);
    },
    []
  );

  const resetToExample = useCallback(() => {
    writeWorkload(DEFAULT_WORKLOAD_LINES.map((line) => ({ ...line })));
  }, []);

  const replaceLines = useCallback((next: WorkloadLine[]) => {
    const parsed = workloadListSchema.safeParse(next);
    if (parsed.success) {
      writeWorkload(parsed.data);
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
    replaceLines,
  };
}
