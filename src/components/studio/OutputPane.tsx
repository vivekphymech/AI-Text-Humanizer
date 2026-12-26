"use client";

import { useState } from "react";
import {
  AlertCircle,
  Check,
  Copy,
  Download,
  RefreshCw,
  RotateCcw,
  ShieldCheck,
} from "lucide-react";
import { CATEGORY_LABELS } from "@/lib/analysis/patterns";
import { cn } from "@/lib/utils/cn";
import type { FlaggedPhrase, RewriteResult } from "@/types/editor";
import styles from "./OutputPane.module.css";

export type OutputTab = "clean" | "diff" | "notes" | "iterations";

interface OutputPaneProps {
  result: RewriteResult | null;
  activeTab: OutputTab;
  onTabChange: (tab: OutputTab) => void;
  onRunAgain: () => void;
  isProcessing: boolean;
}

function HighlightedSource({
  text,
  flagged,
}: {
  text: string;
  flagged: FlaggedPhrase[];
}) {
  if (flagged.length === 0) {
    return (
      <div className={styles.emptyNote}>
        No formulaic phrases or stock transitions were detected in the original draft.
      </div>
    );
  }

  const segments: React.ReactNode[] = [];
  let cursor = 0;

  for (const item of flagged) {
    if (item.startIndex > cursor) {
      segments.push(
        <span key={`t-${cursor}`}>{text.slice(cursor, item.startIndex)}</span>,
      );
    }
    segments.push(
      <mark
        key={item.id}
        className={styles.flaggedMark}
        title={`${CATEGORY_LABELS[item.category]}: ${item.reason}`}
      >
        {text.slice(item.startIndex, item.endIndex)}
      </mark>,
    );
    cursor = item.endIndex;
  }

  if (cursor < text.length) {
    segments.push(<span key={`tail-${cursor}`}>{text.slice(cursor)}</span>);
  }

  return <div className={styles.proseBody}>{segments}</div>;
}

export function OutputPane({
  result,
  activeTab,
  onTabChange,
  onRunAgain,
  isProcessing,
}: OutputPaneProps) {
  const [copied, setCopied] = useState(false);

  const handleCopy = async () => {
    if (!result) return;
    try {
      await navigator.clipboard.writeText(result.revisedText);
      setCopied(true);
      window.setTimeout(() => setCopied(false), 1800);
    } catch {
      // Clipboard API may be blocked in restricted frames.
    }
  };

  const handleDownload = () => {
    if (!result) return;
    const blob = new Blob([`${result.revisedText}\n`], {
      type: "text/markdown;charset=utf-8",
    });
    const url = URL.createObjectURL(blob);
    const link = document.createElement("a");
    link.href = url;
    link.download = "refined-draft.md";
    link.click();
    URL.revokeObjectURL(url);
  };

  const passCount = result ? Math.max(0, result.iterations.length - 1) : 0;

  return (
    <section className={styles.card} aria-labelledby="output-heading">
      <div className={styles.header}>
        <div className={styles.headingGroup}>
          <h2 id="output-heading" className={styles.heading}>
            Revised output
          </h2>
          {result && (
            <span
              className={cn(
                styles.deltaPill,
                result.delta.naturalness > 0
                  ? styles.deltaGood
                  : result.delta.naturalness < 0
                    ? styles.deltaWarn
                    : styles.deltaFlat,
              )}
            >
              {result.delta.naturalness > 0 ? "+" : ""}
              {result.delta.naturalness} pts
            </span>
          )}
        </div>

        <div className={styles.tablist} role="tablist" aria-label="Output view">
          <button
            type="button"
            id="tab-clean"
            role="tab"
            aria-selected={activeTab === "clean"}
            onClick={() => onTabChange("clean")}
            className={cn(styles.tab, activeTab === "clean" && styles.tabActive)}
          >
            Clean draft
          </button>
          <button
            type="button"
            id="tab-diff"
            role="tab"
            aria-selected={activeTab === "diff"}
            onClick={() => onTabChange("diff")}
            className={cn(styles.tab, activeTab === "diff" && styles.tabActive)}
          >
            Compare diff
          </button>
          <button
            type="button"
            id="tab-notes"
            role="tab"
            aria-selected={activeTab === "notes"}
            onClick={() => onTabChange("notes")}
            className={cn(styles.tab, activeTab === "notes" && styles.tabActive)}
          >
            Flags
            {result && result.before.flaggedPhrases.length > 0 && (
              <span className={styles.tabCount}>
                {result.before.flaggedPhrases.length}
              </span>
            )}
          </button>
          <button
            type="button"
            id="tab-iterations"
            role="tab"
            aria-selected={activeTab === "iterations"}
            onClick={() => onTabChange("iterations")}
            className={cn(styles.tab, activeTab === "iterations" && styles.tabActive)}
          >
            Loop
            {passCount > 0 && <span className={styles.tabCount}>{passCount}×</span>}
          </button>
        </div>
      </div>

      {result?.usedFallback && result.fallbackReason && (
        <div className={styles.fallbackNotice} role="status">
          <AlertCircle size={14} strokeWidth={2.1} aria-hidden="true" />
          <span>{result.fallbackReason}</span>
        </div>
      )}

      <div className={styles.well}>
        {!result ? (
          <div className={styles.placeholder}>
            <p className={styles.placeholderTitle}>Ready when you are</p>
            <p className={styles.placeholderSub}>
              Load a sample draft above or paste your own text, then click{" "}
              <strong>Refine draft</strong> to run the iterative loop and inspect diffs.
            </p>
          </div>
        ) : (
          <div
            role="tabpanel"
            aria-labelledby={`tab-${activeTab}`}
            className={styles.panelInner}
            tabIndex={0}
          >
            {activeTab === "clean" && (
              <div className={styles.proseBody}>{result.revisedText}</div>
            )}

            {activeTab === "diff" && (
              <div className={styles.diffWrap}>
                <div className={styles.diffLegend} aria-label="Diff legend">
                  <span className={styles.legendDel}>Removed</span>
                  <span className={styles.legendAdd}>Added</span>
                </div>
                <div className={styles.proseBody}>
                  {result.diff.map((token, idx) => {
                    if (token.type === "added") {
                      return (
                        <ins key={idx} className={styles.diffAdd}>
                          {token.value}
                        </ins>
                      );
                    }
                    if (token.type === "removed") {
                      return (
                        <del key={idx} className={styles.diffDel}>
                          {token.value}
                        </del>
                      );
                    }
                    return <span key={idx}>{token.value}</span>;
                  })}
                </div>
              </div>
            )}

            {activeTab === "notes" && (
              <div className={styles.notesWrap}>
                <HighlightedSource
                  text={result.originalText}
                  flagged={result.before.flaggedPhrases}
                />
                {result.before.flaggedPhrases.length > 0 && (
                  <ul className={styles.flagList}>
                    {result.before.flaggedPhrases.map((item) => (
                      <li key={item.id} className={styles.flagItem}>
                        <div className={styles.flagItemTop}>
                          <AlertCircle size={14} strokeWidth={2} aria-hidden="true" />
                          <strong className={styles.flagPhrase}>
                            &ldquo;{item.phrase}&rdquo;
                          </strong>
                          <span className={styles.flagCat}>
                            {CATEGORY_LABELS[item.category]}
                          </span>
                        </div>
                        <p className={styles.flagReason}>{item.reason}</p>
                        <p className={styles.flagHint}>Tip: {item.suggestion}</p>
                      </li>
                    ))}
                  </ul>
                )}
              </div>
            )}

            {activeTab === "iterations" && (
              <div className={styles.iterWrap}>
                <div className={styles.iterHeader}>
                  <span className={styles.iterEngine}>
                    Engine: <code>{result.providerId}</code>
                  </span>
                  <span className={styles.iterMeaning}>
                    <ShieldCheck size={14} strokeWidth={2.1} aria-hidden="true" />
                    Meaning kept: <strong>{result.meaning.retentionScore}%</strong>
                    {result.meaning.lockedTotal > 0 && (
                      <span>
                        {" "}
                        ({result.meaning.lockedPreserved}/{result.meaning.lockedTotal} facts)
                      </span>
                    )}
                  </span>
                </div>

                <ol className={styles.passTimeline}>
                  {result.iterations.map((item) => (
                    <li key={item.pass} className={styles.passItem}>
                      <div className={styles.passTop}>
                        <span className={styles.passTag}>
                          {item.pass === 0 ? "Baseline" : `Pass ${item.pass}`}
                        </span>
                        <strong className={styles.passStrategy}>{item.strategy}</strong>
                        <span
                          className={cn(
                            styles.passStatus,
                            item.status === "accepted" && styles.statusAccepted,
                            item.status === "rejected" && styles.statusRejected,
                            item.status === "skipped" && styles.statusSkipped,
                          )}
                        >
                          {item.status}
                        </span>
                      </div>
                      <div className={styles.passMeta}>
                        <span>Score: {item.score}</span>
                        <span>Meaning: {item.meaningRetention}%</span>
                        <span>Flags: {item.flaggedCount}</span>
                      </div>
                      <p className={styles.passNote}>{item.note}</p>
                    </li>
                  ))}
                </ol>

                {result.paragraphTraces.length > 0 && (
                  <div className={styles.paraSection}>
                    <h3 className={styles.paraHeading}>Paragraph retry log</h3>
                    <div className={styles.paraList}>
                      {result.paragraphTraces.map((trace) => (
                        <div key={trace.index} className={styles.paraCard}>
                          <div className={styles.paraTop}>
                            <span className={styles.paraTitle}>
                              ¶{trace.index + 1} · {trace.preview}
                            </span>
                            <span className={styles.paraScore}>
                              {trace.beforeScore} → <strong>{trace.afterScore}</strong>
                            </span>
                          </div>
                          <div className={styles.paraMeta}>
                            <span>Meaning {trace.meaningRetention}%</span>
                            <span>
                              Kept pass {trace.acceptedPass} of {trace.passesRun}
                            </span>
                            {trace.rolledBack && (
                              <span className={styles.rollbackTag}>
                                <RotateCcw size={11} strokeWidth={2.2} aria-hidden="true" />
                                Guarded
                              </span>
                            )}
                          </div>
                        </div>
                      ))}
                    </div>
                  </div>
                )}
              </div>
            )}
          </div>
        )}
      </div>

      <div className={styles.footer}>
        <div className={styles.changesSummary}>
          {result && result.changes.length > 0 ? (
            result.changes.slice(0, 3).map((change) => (
              <span key={change.label} className={styles.changeChip}>
                {change.count}× {change.label}
              </span>
            ))
          ) : (
            <span className={styles.metaText}>
              {result ? "Draft already reads cleanly." : "Word-level diff preserved."}
            </span>
          )}
        </div>

        <div className={styles.actionGroup}>
          <button
            type="button"
            id="rerun-btn"
            onClick={onRunAgain}
            disabled={!result || isProcessing}
            className={styles.utilBtn}
            title="Re-run with current settings"
          >
            <RefreshCw size={14} strokeWidth={1.9} aria-hidden="true" />
            <span>Re-run</span>
          </button>
          <button
            type="button"
            id="download-md-btn"
            onClick={handleDownload}
            disabled={!result}
            className={styles.utilBtn}
            title="Download as Markdown"
          >
            <Download size={14} strokeWidth={1.9} aria-hidden="true" />
            <span>.md</span>
          </button>
          <button
            type="button"
            id="copy-draft-btn"
            onClick={handleCopy}
            disabled={!result}
            className={styles.copyBtn}
          >
            {copied ? (
              <>
                <Check size={14} strokeWidth={2.4} aria-hidden="true" />
                <span>Copied</span>
              </>
            ) : (
              <>
                <Copy size={14} strokeWidth={1.9} aria-hidden="true" />
                <span>Copy draft</span>
              </>
            )}
          </button>
        </div>
      </div>
    </section>
  );
}
