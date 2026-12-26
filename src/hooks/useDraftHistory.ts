"use client";

import { useCallback, useSyncExternalStore } from "react";
import { historyRepository } from "@/lib/storage/history-repository";
import { deriveDraftTitle } from "@/lib/utils/cn";
import type { HistoryEntry, RewriteResult } from "@/types/editor";

const EMPTY_HISTORY: HistoryEntry[] = [];
const HISTORY_EVENT = "cadence-history-change";

let cachedRaw: string | null = null;
let cachedList: HistoryEntry[] = EMPTY_HISTORY;

function readHistorySnapshot(): HistoryEntry[] {
  if (typeof window === "undefined") return EMPTY_HISTORY;
  const raw = window.localStorage.getItem("cadence.history.v1");
  if (raw === cachedRaw) return cachedList;
  cachedRaw = raw;
  cachedList = historyRepository.list();
  return cachedList;
}

function subscribeHistory(onChange: () => void): () => void {
  window.addEventListener(HISTORY_EVENT, onChange);
  window.addEventListener("storage", onChange);
  return () => {
    window.removeEventListener(HISTORY_EVENT, onChange);
    window.removeEventListener("storage", onChange);
  };
}

function notifyHistoryChanged() {
  cachedRaw = null;
  window.dispatchEvent(new Event(HISTORY_EVENT));
}

export function useDraftHistory() {
  const entries = useSyncExternalStore(
    subscribeHistory,
    readHistorySnapshot,
    () => EMPTY_HISTORY,
  );

  const saveResult = useCallback((result: RewriteResult) => {
    const id =
      typeof crypto !== "undefined" && typeof crypto.randomUUID === "function"
        ? crypto.randomUUID()
        : `${Date.now()}-${Math.random().toString(36).slice(2, 8)}`;

    const entry: HistoryEntry = {
      id,
      title: deriveDraftTitle(result.originalText),
      createdAt: new Date().toISOString(),
      originalText: result.originalText,
      revisedText: result.revisedText,
      beforeScore: result.before.naturalnessScore,
      afterScore: result.after.naturalnessScore,
      options: result.options,
    };

    historyRepository.save(entry);
    notifyHistoryChanged();
    return entry;
  }, []);

  const removeEntry = useCallback((id: string) => {
    historyRepository.remove(id);
    notifyHistoryChanged();
  }, []);

  const clearHistory = useCallback(() => {
    historyRepository.clear();
    notifyHistoryChanged();
  }, []);

  return { entries, saveResult, removeEntry, clearHistory };
}
