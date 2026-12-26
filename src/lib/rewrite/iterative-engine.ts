import { analyzeText, computeMeaningRetention } from "@/lib/analysis";
import type {
  AppliedChange,
  IterationPassRecord,
  MeaningReport,
  ParagraphTrace,
  RewriteOptions,
} from "@/types/editor";
import { applyContractions } from "./contractions";
import { applyHumanQuirks, applyStructuralRewiring } from "./human-quirks";
import {
  callOpenRouterRewrite,
  getOpenRouterModel,
  isOpenRouterConfigured,
} from "./openrouter";
import { applyPhraseRules } from "./phrase-rules";
import { maskProtectedSpans } from "./protected-spans";
import { varySentenceRhythm } from "./rhythm";

function normalizeSpacingAndPunctuation(text: string): string {
  return text
    .replace(/[ \t]{2,}/g, " ")
    .replace(/ +([,.;:!?])/g, "$1")
    .replace(/([.!?])\s+([a-z])/g, (_, p: string, c: string) => `${p} ${c.toUpperCase()}`)
    .replace(/\n{3,}/g, "\n\n")
    .replace(/^\s+|\s+$/g, "")
    .replace(/^[a-z]/, (c) => c.toUpperCase());
}

function isProtectedStructuralBlock(paragraph: string): boolean {
  const trimmed = paragraph.trim();
  return (
    trimmed.length === 0 ||
    /^```[\s\S]*```$/.test(trimmed) ||
    /^#{1,6}\s/.test(trimmed) ||
    /^(?:[-*+]|\d+\.)\s/.test(trimmed) ||
    trimmed.split("\n").every((line) => /^(?:[-*+]|\d+\.)\s|^>/.test(line.trim()))
  );
}

function makePreview(paragraph: string): string {
  const words = paragraph.trim().split(/\s+/);
  const snippet = words.slice(0, 10).join(" ");
  return words.length > 10 ? `${snippet}…` : snippet;
}

function addChangeCount(
  target: Map<string, { category: string; count: number }>,
  category: string,
  label: string,
  count: number,
) {
  if (count <= 0) return;
  const existing = target.get(label);
  if (existing) {
    existing.count += count;
  } else {
    target.set(label, { category, count });
  }
}

function isBetterCandidate(
  candidateScore: number,
  candidateFlags: number,
  bestScore: number,
  bestFlags: number,
): boolean {
  if (candidateScore > bestScore) return true;
  if (candidateScore === bestScore && candidateFlags < bestFlags) return true;
  return false;
}

interface SingleParagraphRun {
  revisedText: string;
  trace: ParagraphTrace;
  changes: Map<string, { category: string; count: number }>;
  lockedCount: number;
  usedFallback: boolean;
  fallbackReason?: string;
}

function runLocalPass(
  maskedInput: string,
  options: RewriteOptions,
  passNumber: number,
): { text: string; label: string; changes: Array<{ category: string; label: string; count: number }> } {
  let working = maskedInput;
  const passChanges: Array<{ category: string; label: string; count: number }> = [];

  if (passNumber === 1) {
    const phrasePass = applyPhraseRules(working, options.tone, options.strength);
    working = phrasePass.text;
    for (const [label, count] of phrasePass.counts.entries()) {
      passChanges.push({ category: "phrasing", label, count });
    }

    if (options.useContractions) {
      const contractionPass = applyContractions(working, options.tone, options.strength);
      working = contractionPass.text;
      if (contractionPass.count > 0) {
        passChanges.push({
          category: "voice",
          label: "Added natural contractions",
          count: contractionPass.count,
        });
      }
    }

    if (options.varyRhythm) {
      const rhythmPass = varySentenceRhythm(working, options.tone, options.strength);
      working = rhythmPass.text;
      if (rhythmPass.splitCount > 0) {
        passChanges.push({
          category: "rhythm",
          label: "Split dense compound sentences",
          count: rhythmPass.splitCount,
        });
      }
      if (rhythmPass.mergeCount > 0) {
        passChanges.push({
          category: "rhythm",
          label: "Merged uniform short pairs",
          count: rhythmPass.mergeCount,
        });
      }
      if (rhythmPass.openerCount > 0) {
        passChanges.push({
          category: "rhythm",
          label: "Varied repeated openers",
          count: rhythmPass.openerCount,
        });
      }
    }

    return {
      text: normalizeSpacingAndPunctuation(working),
      label: "De-cliché & ground",
      changes: passChanges,
    };
  }

  if (passNumber === 2) {
    const structural = applyStructuralRewiring(working, options.tone, options.strength);
    working = structural.text;
    if (structural.count > 0) {
      passChanges.push({
        category: "structure",
        label: "Rewired clause structure",
        count: structural.count,
      });
    }

    const deeperStrength = options.strength === "light" ? "balanced" : "deep";
    const phrasePass = applyPhraseRules(working, options.tone, deeperStrength);
    working = phrasePass.text;
    for (const [label, count] of phrasePass.counts.entries()) {
      passChanges.push({ category: "phrasing", label, count });
    }

    if (options.varyRhythm) {
      const rhythmPass = varySentenceRhythm(working, options.tone, deeperStrength);
      working = rhythmPass.text;
      if (rhythmPass.splitCount > 0) {
        passChanges.push({
          category: "rhythm",
          label: "Split dense compound sentences",
          count: rhythmPass.splitCount,
        });
      }
      if (rhythmPass.mergeCount > 0) {
        passChanges.push({
          category: "rhythm",
          label: "Merged uniform short pairs",
          count: rhythmPass.mergeCount,
        });
      }
      if (rhythmPass.openerCount > 0) {
        passChanges.push({
          category: "rhythm",
          label: "Varied repeated openers",
          count: rhythmPass.openerCount,
        });
      }
    }

    return {
      text: normalizeSpacingAndPunctuation(working),
      label: "Structural rewiring",
      changes: passChanges,
    };
  }

  // Pass 3+: Human quirks + final connector polish
  const quirksPass = applyHumanQuirks(working, options.tone, options.quirks, passNumber);
  working = quirksPass.text;
  if (quirksPass.count > 0) {
    passChanges.push({
      category: "voice",
      label: "Injected natural human cadence",
      count: quirksPass.count,
    });
  }

  if (options.useContractions) {
    const contractionPass = applyContractions(working, options.tone, "deep");
    working = contractionPass.text;
    if (contractionPass.count > 0) {
      passChanges.push({
        category: "voice",
        label: "Added natural contractions",
        count: contractionPass.count,
      });
    }
  }

  const finalPhrases = applyPhraseRules(working, options.tone, "deep");
  working = finalPhrases.text;
  for (const [label, count] of finalPhrases.counts.entries()) {
    passChanges.push({ category: "phrasing", label, count });
  }

  if (options.varyRhythm) {
    const rhythmPass = varySentenceRhythm(working, options.tone, "deep");
    working = rhythmPass.text;
    if (rhythmPass.splitCount + rhythmPass.mergeCount + rhythmPass.openerCount > 0) {
      passChanges.push({
        category: "rhythm",
        label: "Tuned sentence rhythm",
        count: rhythmPass.splitCount + rhythmPass.mergeCount + rhythmPass.openerCount,
      });
    }
  }

  return {
    text: normalizeSpacingAndPunctuation(working),
    label: passNumber === 3 ? "Voice & human quirks" : `Deep cadence polish (pass ${passNumber})`,
    changes: passChanges,
  };
}

async function processParagraph(
  originalParagraph: string,
  index: number,
  options: RewriteOptions,
  useOpenRouter: boolean,
  targetScore: number,
): Promise<SingleParagraphRun> {
  const baselineAnalysis = analyzeText(originalParagraph);
  const aggregatedChanges = new Map<string, { category: string; count: number }>();

  if (isProtectedStructuralBlock(originalParagraph)) {
    return {
      revisedText: originalParagraph,
      lockedCount: 0,
      usedFallback: false,
      changes: aggregatedChanges,
      trace: {
        index,
        preview: makePreview(originalParagraph),
        beforeScore: baselineAnalysis.naturalnessScore,
        afterScore: baselineAnalysis.naturalnessScore,
        meaningRetention: 100,
        passesRun: 0,
        acceptedPass: 0,
        rolledBack: false,
        history: [
          {
            pass: 0,
            score: baselineAnalysis.naturalnessScore,
            meaningRetention: 100,
            flaggedCount: baselineAnalysis.flaggedPhrases.length,
            strategy: "Protected block",
            status: "skipped",
            note: "Heading, list, or code block preserved verbatim.",
          },
        ],
      },
    };
  }

  const protectedRun = options.preserveCodeAndUrls
    ? maskProtectedSpans(originalParagraph, { includeNumericFacts: true })
    : {
        text: originalParagraph,
        restore: (v: string) => v,
        count: 0,
        tokens: [],
        originals: [],
      };

  const maxPasses = Math.max(1, Math.min(4, options.maxPasses || 3));
  let bestMasked = protectedRun.text;
  let bestRestored = originalParagraph;
  let bestAnalysis = baselineAnalysis;
  let bestMeaning: MeaningReport = {
    retentionScore: 100,
    lockedTotal: protectedRun.count,
    lockedPreserved: protectedRun.count,
    keywordOverlap: 100,
    lengthRatio: 1,
    passed: true,
  };
  let acceptedPass = 0;
  let rolledBack = false;
  let usedFallback = false;
  let fallbackReason: string | undefined;

  const history: IterationPassRecord[] = [
    {
      pass: 0,
      score: baselineAnalysis.naturalnessScore,
      meaningRetention: 100,
      flaggedCount: baselineAnalysis.flaggedPhrases.length,
      strategy: "Baseline",
      status: "baseline",
      note:
        baselineAnalysis.flaggedPhrases.length > 0
          ? `${baselineAnalysis.flaggedPhrases.length} formulaic flag(s) detected.`
          : "No cliché flags; checking cadence.",
    },
  ];

  // Skip paragraphs that already score well above target with zero flags
  if (
    baselineAnalysis.naturalnessScore >= targetScore &&
    baselineAnalysis.flaggedPhrases.length === 0 &&
    !useOpenRouter
  ) {
    return {
      revisedText: originalParagraph,
      lockedCount: protectedRun.count,
      usedFallback: false,
      changes: aggregatedChanges,
      trace: {
        index,
        preview: makePreview(originalParagraph),
        beforeScore: baselineAnalysis.naturalnessScore,
        afterScore: baselineAnalysis.naturalnessScore,
        meaningRetention: 100,
        passesRun: 0,
        acceptedPass: 0,
        rolledBack: false,
        history: [
          ...history,
          {
            pass: 1,
            score: baselineAnalysis.naturalnessScore,
            meaningRetention: 100,
            flaggedCount: 0,
            strategy: "Early stop",
            status: "skipped",
            note: `Already met target score (${targetScore}+) with zero flags.`,
          },
        ],
      },
    };
  }

  let passesRun = 0;
  const minRetention = useOpenRouter
    ? options.strength === "deep"
      ? 56
      : 64
    : 68;

  for (let pass = 1; pass <= maxPasses; pass++) {
    passesRun = pass;

    if (useOpenRouter && !usedFallback) {
      // Early stop after pass 1 if paragraph already cleared target cleanly
      if (pass > 1 && bestAnalysis.naturalnessScore >= targetScore && bestAnalysis.flaggedPhrases.length === 0) {
        history.push({
          pass,
          score: bestAnalysis.naturalnessScore,
          meaningRetention: bestMeaning.retentionScore,
          flaggedCount: 0,
          strategy: "Early stop",
          status: "skipped",
          note: `Cleared target (${targetScore}+) on pass ${acceptedPass}.`,
        });
        break;
      }

      try {
        const baseTemp = pass === 1 ? 0.78 : Math.min(1.02, 0.8 + pass * 0.08);
        const candidatesRaw =
          pass === 1 && maxPasses >= 2
            ? await Promise.all([
                callOpenRouterRewrite({
                  paragraph: bestMasked,
                  options,
                  passNumber: pass,
                  temperature: baseTemp,
                  previousAnalysis: bestAnalysis,
                }),
                callOpenRouterRewrite({
                  paragraph: bestMasked,
                  options: {
                    ...options,
                    quirks: options.quirks === "off" ? "natural" : "bold",
                  },
                  passNumber: pass,
                  temperature: Math.min(1.02, baseTemp + 0.14),
                  previousAnalysis: bestAnalysis,
                }),
              ])
            : [
                await callOpenRouterRewrite({
                  paragraph: bestMasked,
                  options,
                  passNumber: pass,
                  temperature: baseTemp,
                  previousAnalysis: bestAnalysis,
                }),
              ];

        let winnerMasked = "";
        let winnerRestored = "";
        let winnerAnalysis = bestAnalysis;
        let winnerMeaning = bestMeaning;
        let foundValid = false;

        for (const raw of candidatesRaw) {
          // Polish away any residual cliché an LLM might still emit
          const cleaned = runLocalPass(raw, options, 1);
          const restoredCandidate = protectedRun.restore(cleaned.text);
          const analysis = analyzeText(restoredCandidate);
          const meaning = computeMeaningRetention(originalParagraph, restoredCandidate, {
            minRetentionScore: minRetention,
            strictLockedTokens: options.preserveCodeAndUrls,
            extraLockedTokens: options.preserveCodeAndUrls ? protectedRun.originals : [],
          });

          if (!meaning.passed) continue;

          if (
            !foundValid ||
            isBetterCandidate(
              analysis.naturalnessScore,
              analysis.flaggedPhrases.length,
              winnerAnalysis.naturalnessScore,
              winnerAnalysis.flaggedPhrases.length,
            )
          ) {
            winnerMasked = cleaned.text;
            winnerRestored = restoredCandidate;
            winnerAnalysis = analysis;
            winnerMeaning = meaning;
            foundValid = true;
          }
        }

        if (!foundValid) {
          rolledBack = true;
          history.push({
            pass,
            score: bestAnalysis.naturalnessScore,
            meaningRetention: bestMeaning.retentionScore,
            flaggedCount: bestAnalysis.flaggedPhrases.length,
            strategy: `OpenRouter pass ${pass}`,
            status: "rejected",
            note: "Rejected by meaning preservation gate; kept best prior pass.",
          });
          continue;
        }

        const improved =
          pass === 1 ||
          isBetterCandidate(
            winnerAnalysis.naturalnessScore,
            winnerAnalysis.flaggedPhrases.length,
            bestAnalysis.naturalnessScore,
            bestAnalysis.flaggedPhrases.length,
          );

        if (improved) {
          bestMasked = winnerMasked;
          bestRestored = winnerRestored;
          bestAnalysis = winnerAnalysis;
          bestMeaning = winnerMeaning;
          acceptedPass = pass;
          addChangeCount(
            aggregatedChanges,
            "llm",
            candidatesRaw.length > 1
              ? "OpenRouter structural rewrite (best of 2)"
              : "OpenRouter feedback retry",
            1,
          );
          history.push({
            pass,
            score: winnerAnalysis.naturalnessScore,
            meaningRetention: winnerMeaning.retentionScore,
            flaggedCount: winnerAnalysis.flaggedPhrases.length,
            strategy:
              candidatesRaw.length > 1
                ? `OpenRouter pass ${pass} (2 candidates)`
                : `OpenRouter retry ${pass}`,
            status: "accepted",
            note: `Meaning ${winnerMeaning.retentionScore}%, ${winnerAnalysis.flaggedPhrases.length} flag(s).`,
          });
        } else {
          rolledBack = true;
          history.push({
            pass,
            score: winnerAnalysis.naturalnessScore,
            meaningRetention: winnerMeaning.retentionScore,
            flaggedCount: winnerAnalysis.flaggedPhrases.length,
            strategy: `OpenRouter retry ${pass}`,
            status: "rejected",
            note: `Score (${winnerAnalysis.naturalnessScore}) did not beat pass ${acceptedPass} (${bestAnalysis.naturalnessScore}).`,
          });
        }
        continue;
      } catch (err) {
        usedFallback = true;
        fallbackReason =
          err instanceof Error
            ? err.message
            : "OpenRouter request failed; switched to local iterative engine.";
      }
    }

    // Local deterministic multi-pass strategy (always available, zero cost)
    const localRun = runLocalPass(bestMasked, options, pass);
    const restoredCandidate = protectedRun.restore(localRun.text);
    const candidateAnalysis = analyzeText(restoredCandidate);
    const candidateMeaning = computeMeaningRetention(originalParagraph, restoredCandidate, {
      minRetentionScore: 68,
      strictLockedTokens: options.preserveCodeAndUrls,
      extraLockedTokens: options.preserveCodeAndUrls ? protectedRun.originals : [],
    });

    if (localRun.text === bestMasked && pass > 1) {
      history.push({
        pass,
        score: bestAnalysis.naturalnessScore,
        meaningRetention: bestMeaning.retentionScore,
        flaggedCount: bestAnalysis.flaggedPhrases.length,
        strategy: localRun.label,
        status: "skipped",
        note: "No additional safe rule changes left for this paragraph.",
      });
      continue;
    }

    if (!candidateMeaning.passed) {
      rolledBack = true;
      history.push({
        pass,
        score: candidateAnalysis.naturalnessScore,
        meaningRetention: candidateMeaning.retentionScore,
        flaggedCount: candidateAnalysis.flaggedPhrases.length,
        strategy: localRun.label,
        status: "rejected",
        note: `Blocked by meaning guard (${candidateMeaning.retentionScore}% kept, ${candidateMeaning.lockedPreserved}/${candidateMeaning.lockedTotal} facts).`,
      });
      continue;
    }

    const improves = isBetterCandidate(
      candidateAnalysis.naturalnessScore,
      candidateAnalysis.flaggedPhrases.length,
      bestAnalysis.naturalnessScore,
      bestAnalysis.flaggedPhrases.length,
    );

    if (improves || (pass === 1 && localRun.text !== bestMasked && candidateAnalysis.flaggedPhrases.length < bestAnalysis.flaggedPhrases.length)) {
      bestMasked = localRun.text;
      bestRestored = restoredCandidate;
      bestAnalysis = candidateAnalysis;
      bestMeaning = candidateMeaning;
      acceptedPass = pass;
      for (const ch of localRun.changes) {
        addChangeCount(aggregatedChanges, ch.category, ch.label, ch.count);
      }
      history.push({
        pass,
        score: candidateAnalysis.naturalnessScore,
        meaningRetention: candidateMeaning.retentionScore,
        flaggedCount: candidateAnalysis.flaggedPhrases.length,
        strategy: localRun.label,
        status: "accepted",
        note:
          localRun.changes.length > 0
            ? `Applied ${localRun.changes.reduce((sum, c) => sum + c.count, 0)} edit(s).`
            : "Accepted improved draft.",
      });
    } else if (pass === 1 && localRun.text !== bestMasked && candidateAnalysis.naturalnessScore === bestAnalysis.naturalnessScore) {
      // Accept Pass 1 cleanup if it didn't regress score and changed phrasing cleanly
      bestMasked = localRun.text;
      bestRestored = restoredCandidate;
      bestAnalysis = candidateAnalysis;
      bestMeaning = candidateMeaning;
      acceptedPass = pass;
      for (const ch of localRun.changes) {
        addChangeCount(aggregatedChanges, ch.category, ch.label, ch.count);
      }
      history.push({
        pass,
        score: candidateAnalysis.naturalnessScore,
        meaningRetention: candidateMeaning.retentionScore,
        flaggedCount: candidateAnalysis.flaggedPhrases.length,
        strategy: localRun.label,
        status: "accepted",
        note: "Kept cleaner phrasing with unchanged score.",
      });
    } else {
      rolledBack = true;
      history.push({
        pass,
        score: candidateAnalysis.naturalnessScore,
        meaningRetention: candidateMeaning.retentionScore,
        flaggedCount: candidateAnalysis.flaggedPhrases.length,
        strategy: localRun.label,
        status: "rejected",
        note: `Kept pass ${acceptedPass} (${bestAnalysis.naturalnessScore}) over candidate (${candidateAnalysis.naturalnessScore}).`,
      });
    }
  }

  return {
    revisedText: bestRestored,
    lockedCount: protectedRun.count,
    usedFallback,
    fallbackReason,
    changes: aggregatedChanges,
    trace: {
      index,
      preview: makePreview(originalParagraph),
      beforeScore: baselineAnalysis.naturalnessScore,
      afterScore: bestAnalysis.naturalnessScore,
      meaningRetention: bestMeaning.retentionScore,
      passesRun,
      acceptedPass,
      rolledBack,
      history,
    },
  };
}

function buildWholeDraftIterations(
  paragraphRuns: SingleParagraphRun[],
  maxPasses: number,
  beforeScore: number,
  beforeFlags: number,
  afterScore: number,
  afterFlags: number,
  overallMeaning: number,
  engineLabel: string,
): IterationPassRecord[] {
  const timeline: IterationPassRecord[] = [
    {
      pass: 0,
      score: beforeScore,
      meaningRetention: 100,
      flaggedCount: beforeFlags,
      strategy: "Baseline",
      status: "baseline",
      note: `${paragraphRuns.length} paragraph(s) analyzed.`,
    },
  ];

  for (let pass = 1; pass <= maxPasses; pass++) {
    let accepted = 0;
    let rejected = 0;
    let skipped = 0;
    let scoreSum = 0;
    let meaningSum = 0;
    let flagSum = 0;
    let strategyName = `${engineLabel} pass ${pass}`;

    for (const run of paragraphRuns) {
      const record =
        run.trace.history.find((h) => h.pass === pass) ??
        run.trace.history[run.trace.history.length - 1];
      if (!record) continue;

      if (record.status === "accepted") {
        accepted++;
        strategyName = record.strategy;
      } else if (record.status === "rejected") {
        rejected++;
      } else if (record.status === "skipped") {
        skipped++;
      }

      scoreSum += record.score;
      meaningSum += record.meaningRetention;
      flagSum += record.flaggedCount;
    }

    const avgScore =
      pass === maxPasses
        ? afterScore
        : Math.round(scoreSum / Math.max(1, paragraphRuns.length));
    const avgMeaning =
      pass === maxPasses
        ? overallMeaning
        : Math.round(meaningSum / Math.max(1, paragraphRuns.length));
    const flags = pass === maxPasses ? afterFlags : flagSum;

    timeline.push({
      pass,
      score: avgScore,
      meaningRetention: avgMeaning,
      flaggedCount: flags,
      strategy: strategyName,
      status: accepted > 0 ? "accepted" : rejected > 0 ? "rejected" : "skipped",
      note: `${accepted} updated · ${rejected} rolled back · ${skipped} skipped`,
    });
  }

  return timeline;
}

export interface IterativeRewriteOutput {
  revisedText: string;
  changes: AppliedChange[];
  meaning: MeaningReport;
  iterations: IterationPassRecord[];
  paragraphTraces: ParagraphTrace[];
  lockedSpanCount: number;
  providerId: string;
  usedFallback: boolean;
  fallbackReason?: string;
}

export async function runIterativeRewrite(
  input: string,
  options: RewriteOptions,
): Promise<IterativeRewriteOutput> {
  const paragraphs = input.split(/\n{2,}/);
  const openRouterReady = isOpenRouterConfigured();
  const useOpenRouter =
    options.engine === "openrouter"
      ? openRouterReady
      : options.engine === "auto"
        ? openRouterReady
        : false;

  const explicitMissingKey = options.engine === "openrouter" && !openRouterReady;
  const targetScore = Math.max(60, Math.min(96, options.targetScore ?? 85));

  // Process paragraphs in parallel for fast Netlify / Vercel execution
  const runs = await Promise.all(
    paragraphs.map((paragraph, index) =>
      processParagraph(paragraph, index, options, useOpenRouter, targetScore),
    ),
  );

  const revisedText = runs.map((r) => r.revisedText).join("\n\n").trim();
  const before = analyzeText(input);
  const after = analyzeText(revisedText);

  const mergedChanges = new Map<string, { category: string; count: number }>();
  let totalLocked = 0;
  let anyFallback = explicitMissingKey;
  let fallbackReason: string | undefined = explicitMissingKey
    ? "OPENROUTER_API_KEY is not set in this environment. Running local iterative engine instead."
    : undefined;

  for (const run of runs) {
    totalLocked += run.lockedCount;
    if (run.usedFallback) {
      anyFallback = true;
      fallbackReason = fallbackReason ?? run.fallbackReason;
    }
    for (const [label, meta] of run.changes.entries()) {
      addChangeCount(mergedChanges, meta.category, label, meta.count);
    }
  }

  const changes: AppliedChange[] = [...mergedChanges.entries()].map(
    ([label, meta]) => ({
      category: meta.category,
      label,
      count: meta.count,
    }),
  );

  const overallMeaning = computeMeaningRetention(input, revisedText, {
    minRetentionScore: useOpenRouter && !anyFallback ? 56 : 68,
    strictLockedTokens: options.preserveCodeAndUrls,
  });

  const maxPasses = Math.max(1, Math.min(4, options.maxPasses || 3));
  const engineActive = useOpenRouter && !anyFallback;
  const providerId = engineActive
    ? `openrouter:${getOpenRouterModel()}`
    : "local-iterative-v2";

  const iterations = buildWholeDraftIterations(
    runs,
    maxPasses,
    before.naturalnessScore,
    before.flaggedPhrases.length,
    after.naturalnessScore,
    after.flaggedPhrases.length,
    overallMeaning.retentionScore,
    engineActive ? "OpenRouter" : "Local",
  );

  return {
    revisedText,
    changes,
    meaning: overallMeaning,
    iterations,
    paragraphTraces: runs.map((r) => r.trace),
    lockedSpanCount: totalLocked,
    providerId,
    usedFallback: anyFallback,
    fallbackReason,
  };
}
