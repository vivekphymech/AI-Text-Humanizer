import { AlertTriangle, CheckCircle2, ShieldAlert } from "lucide-react";
import { ScoreGauge } from "@/components/ui/ScoreGauge";
import { cn } from "@/lib/utils/cn";
import type { AnalysisResult, RewriteResult } from "@/types/editor";
import styles from "./ScorePanel.module.css";

interface ScorePanelProps {
  result: RewriteResult | null;
  liveAnalysis: AnalysisResult | null;
}

export function ScorePanel({ result, liveAnalysis }: ScorePanelProps) {
  const active = result ? result.after : liveAnalysis;
  const previous = result ? result.before : null;

  if (!active || active.metrics.wordCount === 0) {
    return (
      <section className={styles.emptyCard} aria-label="Stylometry score summary">
        <p className={styles.emptyTitle}>Stylometry readout</p>
        <p className={styles.emptyText}>
          Start typing or load a sample draft to inspect naturalness score, sentence cadence,
          and readability metrics in real time.
        </p>
      </section>
    );
  }

  const riskMeta =
    active.riskBand === "low"
      ? {
          label: "Low flag risk",
          className: styles.riskGood,
          Icon: CheckCircle2,
        }
      : active.riskBand === "moderate"
        ? {
            label: "Moderate flag risk",
            className: styles.riskWarn,
            Icon: AlertTriangle,
          }
        : {
            label: "High flag risk",
            className: styles.riskHigh,
            Icon: ShieldAlert,
          };

  const RiskIcon = riskMeta.Icon;

  return (
    <section className={styles.card} aria-label="Stylometry score breakdown">
      <div className={styles.overview}>
        <ScoreGauge
          score={active.naturalnessScore}
          previousScore={previous?.naturalnessScore}
          label={result ? "Revised" : "Current"}
          size={128}
        />

        <div className={styles.overviewMeta}>
          <span className={cn(styles.riskBadge, riskMeta.className)}>
            <RiskIcon size={14} strokeWidth={2.2} aria-hidden="true" />
            <span>{riskMeta.label}</span>
          </span>

          <h2 className={styles.overviewTitle}>
            {result ? "Before vs. after score" : "Draft voice estimate"}
          </h2>

          {result ? (
            <p className={styles.deltaLine}>
              <span>{result.before.naturalnessScore}</span>
              <span aria-hidden="true">→</span>
              <strong>{result.after.naturalnessScore}</strong>
              <span className={styles.deltaSub}>
                ({result.delta.naturalness >= 0 ? "+" : ""}
                {result.delta.naturalness} naturalness ·{" "}
                {Math.max(0, result.before.flaggedPhrases.length - result.after.flaggedPhrases.length)}{" "}
                flags resolved)
              </span>
            </p>
          ) : (
            <p className={styles.deltaLine}>
              Est. synthetic-style signal: <strong>{active.aiSignalScore}%</strong>
            </p>
          )}

          <p className={styles.honestNote}>
            Heuristic stylometry estimate based on rhythm, phrasing, and voice — not an external
            detector guarantee.
          </p>
        </div>
      </div>

      <div className={styles.barsCol}>
        <h3 className={styles.sectionLabel}>Signal breakdown</h3>
        <div className={styles.barsList}>
          {active.subScores.map((sub) => {
            const beforeSub = previous?.subScores.find((item) => item.key === sub.key);
            const diff = beforeSub ? sub.score - beforeSub.score : null;

            return (
              <div key={sub.key} className={styles.barRow}>
                <div className={styles.barHeader}>
                  <span className={styles.barName}>{sub.label}</span>
                  <span className={styles.barValues}>
                    {diff !== null && diff !== 0 && (
                      <span
                        className={cn(
                          styles.barDelta,
                          diff > 0 ? styles.barDeltaUp : styles.barDeltaDown,
                        )}
                      >
                        {diff > 0 ? "+" : ""}
                        {diff}
                      </span>
                    )}
                    <strong>{sub.score}</strong>
                  </span>
                </div>
                <div className={styles.track} aria-hidden="true">
                  <div
                    className={cn(
                      styles.fill,
                      sub.score >= 72
                        ? styles.fillGood
                        : sub.score >= 48
                          ? styles.fillWarn
                          : styles.fillHigh,
                    )}
                    style={{ inlineSize: `${sub.score}%` }}
                  />
                  {beforeSub && beforeSub.score !== sub.score && (
                    <span
                      className={styles.tick}
                      style={{ insetInlineStart: `${beforeSub.score}%` }}
                      title={`Before: ${beforeSub.score}`}
                    />
                  )}
                </div>
                <span className={styles.barSummary}>{sub.summary}</span>
              </div>
            );
          })}
        </div>
      </div>

      <div className={styles.statsStrip}>
        <div className={styles.statCell}>
          <span className={styles.statLabel}>Flesch ease</span>
          <span className={styles.statVal}>{active.metrics.fleschReadingEase}</span>
        </div>
        <div className={styles.statCell}>
          <span className={styles.statLabel}>Grade level</span>
          <span className={styles.statVal}>{active.metrics.fleschKincaidGrade}</span>
        </div>
        <div className={styles.statCell}>
          <span className={styles.statLabel}>Avg sentence</span>
          <span className={styles.statVal}>{active.metrics.avgSentenceLength}w</span>
        </div>
        <div className={styles.statCell}>
          <span className={styles.statLabel}>Cadence spread</span>
          <span className={styles.statVal}>±{active.metrics.sentenceLengthStdDev}w</span>
        </div>
        <div className={styles.statCell}>
          <span className={styles.statLabel}>Read time</span>
          <span className={styles.statVal}>{active.metrics.readingTimeMinutes} min</span>
        </div>
        {result && (
          <div className={styles.statCell}>
            <span className={styles.statLabel}>Meaning kept</span>
            <span className={styles.statVal}>{result.meaning.retentionScore}%</span>
          </div>
        )}
        {result && (
          <div className={styles.statCell}>
            <span className={styles.statLabel}>Facts locked</span>
            <span className={styles.statVal}>
              {result.meaning.lockedPreserved}/{result.meaning.lockedTotal}
            </span>
          </div>
        )}
      </div>
    </section>
  );
}
