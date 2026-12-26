import type { Metadata } from "next";
import Link from "next/link";
import { ArrowLeft } from "lucide-react";
import { TopBar } from "@/components/layout/TopBar";
import { FORMULAIC_PATTERNS } from "@/lib/analysis/patterns";
import styles from "./methodology.module.css";

export const metadata: Metadata = {
  title: "Methodology — Cadence",
  description:
    "How Cadence computes stylometry scores, transforms drafts deterministically, and structures storage without SQL.",
};

const WEIGHT_ROWS = [
  {
    name: "Phrase originality",
    weight: "34%",
    detail:
      "Counts weighted formulaic openers, clichés, stiff transitions, filler lead-ins, and template sign-offs per 100 words.",
  },
  {
    name: "Sentence cadence (burstiness)",
    weight: "24%",
    detail:
      "Measures the coefficient of variation (std dev / mean) of sentence lengths. Natural writing mixes short punchy lines with longer explanations.",
  },
  {
    name: "Voice & directness",
    weight: "18%",
    detail:
      "Rewards natural contractions and active phrasing while gently penalizing heavy passive-voice clusters.",
  },
  {
    name: "Word variety (MATTR)",
    weight: "14%",
    detail:
      "Uses a 42-word moving-average type-token ratio so longer blog posts are scored fairly alongside short drafts.",
  },
  {
    name: "Opener variety",
    weight: "10%",
    detail:
      "Flags consecutive or closely repeated sentence starters such as back-to-back 'Additionally' or 'However' lines.",
  },
];

const PIPELINE_STAGES = [
  {
    step: "01",
    title: "Lock protected spans",
    body: "Fenced code blocks, inline code, URLs, and quoted strings are swapped with inert tokens so rules never mutate technical literals.",
  },
  {
    step: "02",
    title: "De-cliché & trim boilerplate",
    body: "Tone- and depth-aware replacement rules swap stiff buzzwords, cut throat-clearing lead-ins, and preserve original capitalization.",
  },
  {
    step: "03",
    title: "Apply natural contractions",
    body: "Converts rigid pairs ('do not', 'it is', 'cannot') according to tone—light technical mode keeps contractions restrained.",
  },
  {
    step: "04",
    title: "Reshape cadence & openers",
    body: "Splits long semicolon/relative-clause sentences, pairs occasional uniform short lines, and varies repeated consecutive starters.",
  },
  {
    step: "05",
    title: "Restore spans & compute diff",
    body: "Normalizes whitespace, restores locked literals, scores the revised output, and computes a word-level LCS diff.",
  },
];

export default function MethodologyPage() {
  return (
    <div className={styles.shell}>
      <TopBar showHistoryButton={false} />

      <main className={styles.main}>
        <Link href="/" className={styles.backLink}>
          <ArrowLeft size={15} strokeWidth={2} aria-hidden="true" />
          <span>Back to Studio</span>
        </Link>

        <header className={styles.hero}>
          <h1 className={styles.title}>How the scoring and rewrite engine works</h1>
          <p className={styles.lead}>
            Cadence avoids black-box prompts and random scores. Every metric and edit comes from
            deterministic TypeScript modules running behind Zod-validated Next.js route handlers.
          </p>
        </header>

        <section className={styles.card} aria-labelledby="weights-heading">
          <h2 id="weights-heading" className={styles.cardTitle}>
            Stylometry weights ({FORMULAIC_PATTERNS.length} active phrase rules)
          </h2>
          <p className={styles.cardLead}>
            Naturalness is scored from 0 to 100 as a weighted composite of five independent signals.
            Scores 72+ indicate low flag risk; 48–71 moderate; below 48 high.
          </p>
          <div className={styles.tableWrap}>
            <table className={styles.table}>
              <thead>
                <tr>
                  <th scope="col">Signal</th>
                  <th scope="col">Weight</th>
                  <th scope="col">What it measures</th>
                </tr>
              </thead>
              <tbody>
                {WEIGHT_ROWS.map((row) => (
                  <tr key={row.name}>
                    <th scope="row">{row.name}</th>
                    <td className={styles.monoCell}>{row.weight}</td>
                    <td>{row.detail}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </section>

        <section className={styles.card} aria-labelledby="pipeline-heading">
          <h2 id="pipeline-heading" className={styles.cardTitle}>
            Five-stage editorial pipeline
          </h2>
          <ol className={styles.stageGrid}>
            {PIPELINE_STAGES.map((stage) => (
              <li key={stage.step} className={styles.stageItem}>
                <span className={styles.stageNum}>{stage.step}</span>
                <h3 className={styles.stageTitle}>{stage.title}</h3>
                <p className={styles.stageBody}>{stage.body}</p>
              </li>
            ))}
          </ol>
        </section>

        <section className={styles.card} aria-labelledby="architecture-heading">
          <h2 id="architecture-heading" className={styles.cardTitle}>
            Extension boundaries (zero SQL required today)
          </h2>
          <div className={styles.archGrid}>
            <div className={styles.archBox}>
              <h3 className={styles.archName}>RewriteProvider</h3>
              <p className={styles.archText}>
                Defined in <code>src/lib/rewrite/provider.ts</code>. The UI and{" "}
                <code>POST /api/rewrite</code> only depend on the interface, so an API-backed model
                adapter can plug in beside <code>localHeuristicProvider</code> without changing any
                UI code.
              </p>
            </div>
            <div className={styles.archBox}>
              <h3 className={styles.archName}>HistoryRepository</h3>
              <p className={styles.archText}>
                Defined in <code>src/lib/storage/history-repository.ts</code>. Today it persists
                revisions in <code>localStorage</code>. Swapping in Postgres or SQLite later only
                means writing a new implementation of the same four methods.
              </p>
            </div>
          </div>
        </section>

        <p className={styles.disclaimer}>
          Note: Heuristic stylometry catches robotic phrasing and monotonous pacing. It is not a
          guarantee against third-party AI detectors, and human editorial review is always worth
          doing before publishing.
        </p>
      </main>
    </div>
  );
}
