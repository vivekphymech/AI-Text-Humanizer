import { analyzeText } from "@/lib/analysis";
import type { RewriteOptions, RewriteResult } from "@/types/editor";
import { computeWordDiff } from "./diff";
import { localHeuristicProvider, type RewriteProvider } from "./provider";

export const DEFAULT_REWRITE_OPTIONS: RewriteOptions = {
  tone: "editorial",
  strength: "balanced",
  useContractions: true,
  varyRhythm: true,
  preserveCodeAndUrls: true,
};

export async function rewriteText(
  text: string,
  partialOptions?: Partial<RewriteOptions>,
  provider: RewriteProvider = localHeuristicProvider,
): Promise<RewriteResult> {
  const options: RewriteOptions = {
    ...DEFAULT_REWRITE_OPTIONS,
    ...partialOptions,
  };

  const trimmed = text.trim();
  const before = analyzeText(trimmed);
  const output = await provider.rewrite(trimmed, options);
  const after = analyzeText(output.revisedText);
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
    changes: output.changes,
    diff,
    providerId: output.providerId,
  };
}

export { computeWordDiff } from "./diff";
export { maskProtectedSpans } from "./protected-spans";
export { localHeuristicProvider, type RewriteProvider } from "./provider";
