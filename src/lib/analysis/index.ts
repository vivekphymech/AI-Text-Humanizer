import type { AnalysisResult } from "@/types/editor";
import { scoreText } from "./scorer";

export function analyzeText(text: string): AnalysisResult {
  return scoreText(text);
}

export { FORMULAIC_PATTERNS, CATEGORY_LABELS } from "./patterns";
export { computeTextMetrics, splitSentences, splitParagraphs } from "./text-metrics";
export { computeMeaningRetention, extractFactualTokens } from "./meaning";
