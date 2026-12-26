"use client";

import { Trash2, X, ArrowUpRight } from "lucide-react";
import { formatRelativeTime } from "@/lib/utils/cn";
import type { HistoryEntry } from "@/types/editor";
import styles from "./HistoryDrawer.module.css";

interface HistoryDrawerProps {
  open: boolean;
  entries: HistoryEntry[];
  onClose: () => void;
  onRestore: (entry: HistoryEntry) => void;
  onRemove: (id: string) => void;
  onClearAll: () => void;
}

export function HistoryDrawer({
  open,
  entries,
  onClose,
  onRestore,
  onRemove,
  onClearAll,
}: HistoryDrawerProps) {
  if (!open) return null;

  return (
    <aside className={styles.drawer} aria-label="Saved revision history">
      <div className={styles.header}>
        <div>
          <h2 className={styles.title}>Revision history</h2>
          <p className={styles.subtitle}>Stored locally in this browser</p>
        </div>
        <button
          type="button"
          id="close-history-btn"
          onClick={onClose}
          className={styles.closeBtn}
          aria-label="Close history panel"
        >
          <X size={16} strokeWidth={2} aria-hidden="true" />
        </button>
      </div>

      {entries.length === 0 ? (
        <div className={styles.empty}>
          <p>No saved revisions yet. Refine a draft and it will appear here automatically.</p>
        </div>
      ) : (
        <>
          <ul className={styles.list}>
            {entries.map((entry) => {
              const delta = entry.afterScore - entry.beforeScore;
              return (
                <li key={entry.id} className={styles.item}>
                  <button
                    type="button"
                    onClick={() => onRestore(entry)}
                    className={styles.itemMain}
                  >
                    <span className={styles.itemTitle}>{entry.title}</span>
                    <span className={styles.itemMeta}>
                      <span>
                        {entry.beforeScore} → <strong>{entry.afterScore}</strong>{" "}
                        ({delta >= 0 ? "+" : ""}
                        {delta})
                      </span>
                      <span aria-hidden="true">·</span>
                      <span>{entry.options.tone}</span>
                      <span aria-hidden="true">·</span>
                      <span>{formatRelativeTime(entry.createdAt)}</span>
                    </span>
                    <span className={styles.restoreHint}>
                      Restore draft <ArrowUpRight size={12} aria-hidden="true" />
                    </span>
                  </button>
                  <button
                    type="button"
                    onClick={() => onRemove(entry.id)}
                    className={styles.deleteBtn}
                    aria-label={`Delete ${entry.title}`}
                  >
                    <Trash2 size={14} strokeWidth={1.85} aria-hidden="true" />
                  </button>
                </li>
              );
            })}
          </ul>

          <div className={styles.footer}>
            <button type="button" onClick={onClearAll} className={styles.clearBtn}>
              Clear all history
            </button>
          </div>
        </>
      )}
    </aside>
  );
}
