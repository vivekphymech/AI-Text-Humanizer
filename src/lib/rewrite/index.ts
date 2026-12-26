import { analyzeText, computeMeaningRetention } from "@/lib/analysis";
import type { RewriteOptions, RewriteResult } from "@/types/editor";
import { computeWordDiff } from "./diff";
import { runIterativeRewrite } from "./iterative-engine";
import { type RewriteProvider } from "./provider";

export const DEFAULT_REWRITE_OPTIONS: RewriteOptions = {
  tone: "editorial",
  strength: "balanced",
  useContractions: true,
  varyRhythm: true,
  preserveCodeAndUrls: true,
  maxPasses: 3,
  quirks: "natural",
  engine: "auto",
  targetScore: 85,
};

export async function rewriteText(
  text: string,
  partialOptions?: Partial<RewriteOptions>,
  customProvider?: RewriteProvider,
): Promise<RewriteResult> {
  const options: RewriteOptions = {
    ...DEFAULT_REWRITE_OPTIONS,
    ...partialOptions,
  };

  const trimmed = text.trim();
  const before = analyzeText(trimmed);

  // If a caller explicitly passes a custom RewriteProvider, run it directly
  if (customProvider) {
    const output = await customProvider.rewrite(trimmed, options);
    const after = analyzeText(output.revisedText);
    const meaning = computeMeaningRetention(trimmed, output.revisedText, {
      strictLockedTokens: options.preserveCodeAndUrls,
    });
    const diff = computeWordDiff(trimmed, output.revisedText);

    return {
      originalText: trimmed,
      revisedText: output.revisedText,
      options,
      before,
      after,
      delta: {
        naturalness: after.naturalnessScore - before.naturalnessScore,
        burstiness: Number(
          (after.metrics.burstinessRatio - before.metrics.burstinessRatio).toFixed(2),
        ),
        flaggedPhrases: after.flaggedPhrases.length - before.flaggedPhrases.length,
        wordCount: after.metrics.wordCount - before.metrics.wordCount,
      },
      meaning,
      iterations: [
        {
          pass: 0,
          score: before.naturalnessScore,
          meaningRetention: 100,
          flaggedCount: before.flaggedPhrases.length,
          strategy: "Baseline",
          status: "baseline",
          note: "Initial draft.",
        },
        {
          pass: 1,
          score: after.naturalnessScore,
          meaningRetention: meaning.retentionScore,
          flaggedCount: after.flaggedPhrases.length,
          strategy: output.providerId,
          status: "accepted",
          note: "Custom provider pass.",
        },
      ],
      paragraphTraces: [],
      lockedSpanCount: meaning.lockedTotal,
      changes: output.changes,
      diff,
      providerId: output.providerId,
    };
  }

  const iterative = await runIterativeRewrite(trimmed, options);
  const after = analyzeText(iterative.revisedText);
  const diff = computeWordDiff(trimmed, iterative.revisedText);

  return {
    originalText: trimmed,
    revisedText: iterative.revisedText,
    options,
    before,
    after,
    delta: {
      naturalness: after.naturalnessScore - before.naturalnessScore,
      burstiness: Number(
        (after.metrics.burstinessRatio - before.metrics.burstinessRatio).toFixed(2),
      ),
      flaggedPhrases: after.flaggedPhrases.length - before.flaggedPhrases.length,
      wordCount: after.metrics.wordCount - before.metrics.wordCount,
    },
    meaning: iterative.meaning,
    iterations: iterative.iterations,
    paragraphTraces: iterative.paragraphTraces,
    lockedSpanCount: iterative.lockedSpanCount,
    changes: iterative.changes,
    diff,
    providerId: iterative.providerId,
    usedFallback: iterative.usedFallback,
    fallbackReason: iterative.fallbackReason,
  };
}

export { computeWordDiff } from "./diff";
export { maskProtectedSpans } from "./protected-spans";
export { localHeuristicProvider, type RewriteProvider } from "./provider";
export { isOpenRouterConfigured, getOpenRouterModel } from "./openrouter";
