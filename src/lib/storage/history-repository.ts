import type { HistoryEntry } from "@/types/editor";

const STORAGE_KEY = "cadence.history.v1";
const MAX_ENTRIES = 25;

/**
 * Storage contract kept independent of localStorage so a SQL/Prisma repository
 * can replace it later without touching UI hooks.
 */
export interface HistoryRepository {
  list(): HistoryEntry[];
  save(entry: HistoryEntry): HistoryEntry[];
  remove(id: string): HistoryEntry[];
  clear(): void;
}

class LocalStorageHistoryRepository implements HistoryRepository {
  private isAvailable(): boolean {
    return typeof window !== "undefined" && typeof window.localStorage !== "undefined";
  }

  list(): HistoryEntry[] {
    if (!this.isAvailable()) return [];
    try {
      const raw = window.localStorage.getItem(STORAGE_KEY);
      if (!raw) return [];
      const parsed = JSON.parse(raw);
      return Array.isArray(parsed) ? (parsed as HistoryEntry[]) : [];
    } catch {
      return [];
    }
  }

  save(entry: HistoryEntry): HistoryEntry[] {
    const existing = this.list().filter((item) => item.id !== entry.id);
    const updated = [entry, ...existing].slice(0, MAX_ENTRIES);
    if (this.isAvailable()) {
      try {
        window.localStorage.setItem(STORAGE_KEY, JSON.stringify(updated));
      } catch {
        // Ignore quota errors gracefully; caller still holds state in memory.
      }
    }
    return updated;
  }

  remove(id: string): HistoryEntry[] {
    const updated = this.list().filter((item) => item.id !== id);
    if (this.isAvailable()) {
      try {
        window.localStorage.setItem(STORAGE_KEY, JSON.stringify(updated));
      } catch {
        // Ignore storage write errors.
      }
    }
    return updated;
  }

  clear(): void {
    if (!this.isAvailable()) return;
    try {
      window.localStorage.removeItem(STORAGE_KEY);
    } catch {
      // Ignore storage errors.
    }
  }
}

export const historyRepository: HistoryRepository = new LocalStorageHistoryRepository();
