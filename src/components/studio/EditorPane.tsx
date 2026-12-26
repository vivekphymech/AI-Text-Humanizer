"use client";

import { ArrowRight, RotateCcw, Trash2 } from "lucide-react";
import { cn } from "@/lib/utils/cn";
import type { AnalysisResult } from "@/types/editor";
import styles from "./EditorPane.module.css";

interface EditorPaneProps {
  value: string;
  onChange: (value: string) => void;
  onSubmit: () => void;
  onClear: () => void;
  isProcessing: boolean;
  liveAnalysis: AnalysisResult | null;
  errorMessage: string | null;
}

export function EditorPane({
  value,
  onChange,
  onSubmit,
  onClear,
  isProcessing,
  liveAnalysis,
  errorMessage,
}: EditorPaneProps) {
  const words = value.trim() ? value.trim().split(/\s+/).length : 0;
  const chars = value.length;
  const isEmpty = value.trim().length === 0;

  const riskLabel =
    liveAnalysis?.riskBand === "low"
      ? "Low flag risk"
      : liveAnalysis?.riskBand === "moderate"
        ? "Moderate risk"
        : liveAnalysis?.riskBand === "high"
          ? "High flag risk"
          : "";

  const handleKeyDown = (event: React.KeyboardEvent<HTMLTextAreaElement>) => {
    if ((event.metaKey || event.ctrlKey) && event.key === "Enter" && !isEmpty && !isProcessing) {
      event.preventDefault();
      onSubmit();
    }
  };

  return (
    <section className={styles.card} aria-labelledby="source-heading">
      <div className={styles.header}>
        <div className={styles.titleRow}>
          <h2 id="source-heading" className={styles.heading}>
            Source draft
          </h2>
          {liveAnalysis && !isEmpty && (
            <span
              className={cn(
                styles.liveBadge,
                liveAnalysis.riskBand === "low" && styles.badgeGood,
                liveAnalysis.riskBand === "moderate" && styles.badgeWarn,
                liveAnalysis.riskBand === "high" && styles.badgeHigh,
              )}
            >
              {liveAnalysis.naturalnessScore} · {riskLabel}
            </span>
          )}
        </div>

        <button
          type="button"
          id="clear-draft-btn"
          onClick={onClear}
          disabled={isEmpty || isProcessing}
          className={styles.ghostBtn}
          aria-label="Clear source draft"
        >
          <Trash2 size={14} strokeWidth={1.85} aria-hidden="true" />
          <span>Clear</span>
        </button>
      </div>

      <div className={styles.well}>
        <label htmlFor="source-textarea" className="sr-only">
          Paste or type your blog draft
        </label>
        <textarea
          id="source-textarea"
          value={value}
          onChange={(e) => onChange(e.target.value)}
          onKeyDown={handleKeyDown}
          placeholder="Paste a blog post, tutorial section, or paragraph here to check formulaic phrasing and refine its voice..."
          className={styles.textarea}
          spellCheck
        />
      </div>

      {errorMessage && (
        <p className={styles.errorBanner} role="alert">
          {errorMessage}
        </p>
      )}

      <div className={styles.footer}>
        <div className={styles.meta}>
          <span>{words.toLocaleString()} words</span>
          <span aria-hidden="true">·</span>
          <span>{chars.toLocaleString()} chars</span>
          {liveAnalysis && liveAnalysis.flaggedPhrases.length > 0 && (
            <>
              <span aria-hidden="true">·</span>
              <span className={styles.flagHint}>
                {liveAnalysis.flaggedPhrases.length} phrase
                {liveAnalysis.flaggedPhrases.length === 1 ? "" : "s"} flagged
              </span>
            </>
          )}
        </div>

        <button
          type="button"
          id="refine-submit-btn"
          onClick={onSubmit}
          disabled={isEmpty || isProcessing}
          className={styles.primaryBtn}
        >
          {isProcessing ? (
            <>
              <RotateCcw size={15} className={styles.spinIcon} aria-hidden="true" />
              <span>Refining...</span>
            </>
          ) : (
            <>
              <span>Refine draft</span>
              <ArrowRight size={15} strokeWidth={2.2} aria-hidden="true" />
            </>
          )}
        </button>
      </div>
    </section>
  );
}
