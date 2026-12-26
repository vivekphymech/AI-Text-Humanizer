import type {
  AnalysisResult,
  FlaggedPhrase,
  RiskBand,
  SentenceDiagnostic,
  SubScore,
} from "@/types/editor";
import { FORMULAIC_PATTERNS } from "./patterns";
import { computeTextMetrics, isLikelyPassive, type RawSentence } from "./text-metrics";

function clamp(value: number, min = 0, max = 100): number {
  return Math.max(min, Math.min(max, Math.round(value)));
}

function findSentenceIndex(sentences: RawSentence[], charIndex: number): number {
  for (let i = 0; i < sentences.length; i++) {
    if (charIndex >= sentences[i].startIndex && charIndex <= sentences[i].endIndex) {
      return i;
    }
  }
  return Math.max(0, sentences.length - 1);
}

export function detectFlaggedPhrases(
  text: string,
  sentences: RawSentence[],
): { flagged: FlaggedPhrase[]; severityTotal: number } {
  const flagged: FlaggedPhrase[] = [];
  const usedRanges: Array<[number, number]> = [];
  let severityTotal = 0;

  // Higher-severity/longer matches take precedence if spans overlap.
  const orderedPatterns = [...FORMULAIC_PATTERNS].sort(
    (a, b) => b.phrase.length - a.phrase.length,
  );

  for (const item of orderedPatterns) {
    const regex = new RegExp(item.pattern.source, item.pattern.flags);
    let match: RegExpExecArray | null;

    while ((match = regex.exec(text)) !== null) {
      const startIndex = match.index;
      const endIndex = startIndex + match[0].length;
      const overlaps = usedRanges.some(
        ([usedStart, usedEnd]) => startIndex < usedEnd && endIndex > usedStart,
      );
      if (overlaps) continue;

      usedRanges.push([startIndex, endIndex]);
      severityTotal += item.severity;
      flagged.push({
        id: `${item.category}-${startIndex}-${endIndex}`,
        phrase: match[0],
        category: item.category,
        reason: item.reason,
        suggestion: item.suggestion,
        startIndex,
        endIndex,
        sentenceIndex: findSentenceIndex(sentences, startIndex),
      });
    }
  }

  flagged.sort((a, b) => a.startIndex - b.startIndex);
  return { flagged, severityTotal };
}

function buildSentenceDiagnostics(
  sentences: RawSentence[],
  flagged: FlaggedPhrase[],
  avgLength: number,
): SentenceDiagnostic[] {
  const bySentence = new Map<number, FlaggedPhrase[]>();
  for (const item of flagged) {
    const list = bySentence.get(item.sentenceIndex) ?? [];
    list.push(item);
    bySentence.set(item.sentenceIndex, list);
  }

  const prevOpeners: string[] = [];

  return sentences.map((sentence, index) => {
    const flags: string[] = [];
    const wordCount = sentence.words.length;
    const matches = bySentence.get(index) ?? [];

    for (const m of matches) {
      flags.push(`Contains "${m.phrase}"`);
    }

    if (wordCount > 30) {
      flags.push(`Long sentence (${wordCount} words) — consider splitting`);
    } else if (
      sentences.length >= 4 &&
      avgLength >= 13 &&
      Math.abs(wordCount - avgLength) <= 2 &&
      index > 0 &&
      Math.abs(sentences[index - 1].words.length - wordCount) <= 2
    ) {
      flags.push("Uniform rhythm next to previous sentence");
    }

    if (isLikelyPassive(sentence)) {
      flags.push("Passive construction detected");
    }

    const opener = sentence.words[0]?.toLowerCase() ?? "";
    if (opener && prevOpeners.slice(-2).includes(opener)) {
      flags.push(`Repeats opener "${sentence.words[0]}"`);
    }
    prevOpeners.push(opener);

    return { index, text: sentence.text, wordCount, flags };
  });
}

function classifyRisk(naturalnessScore: number): RiskBand {
  if (naturalnessScore >= 72) return "low";
  if (naturalnessScore >= 48) return "moderate";
  return "high";
}

export function scoreText(text: string): AnalysisResult {
  const trimmed = text.trim();
  if (!trimmed) {
    return {
      naturalnessScore: 0,
      aiSignalScore: 0,
      riskBand: "low",
      metrics: {
        wordCount: 0,
        charCount: 0,
        sentenceCount: 0,
        paragraphCount: 0,
        readingTimeMinutes: 0,
        avgSentenceLength: 0,
        sentenceLengthStdDev: 0,
        burstinessRatio: 0,
        lexicalDiversity: 0,
        contractionRate: 0,
        passiveRatio: 0,
        repeatedOpenerCount: 0,
        fleschReadingEase: 0,
        fleschKincaidGrade: 0,
      },
      subScores: [],
      flaggedPhrases: [],
      sentenceDiagnostics: [],
    };
  }

  const { metrics, sentences } = computeTextMetrics(trimmed);
  const { flagged, severityTotal } = detectFlaggedPhrases(trimmed, sentences);

  // 1. Burstiness (sentence rhythm variety): healthy human writing usually sits around 0.42–0.75 CV
  let burstinessScore = 62;
  if (metrics.sentenceCount >= 3) {
    burstinessScore = clamp((metrics.burstinessRatio / 0.56) * 92);
    if (metrics.burstinessRatio < 0.24) {
      burstinessScore = clamp(burstinessScore - 14);
    }
    if (metrics.avgSentenceLength > 26) {
      burstinessScore = clamp(burstinessScore - 10);
    }
  } else if (metrics.sentenceCount === 2) {
    burstinessScore = clamp(55 + metrics.burstinessRatio * 55);
  }

  // 2. Phrase naturalness (penalize formulaic AI clichés weighted per 100 words)
  const wordFactor = Math.max(45, metrics.wordCount) / 100;
  const weightedDensity = severityTotal / wordFactor;
  const phraseNaturalnessScore = clamp(100 - weightedDensity * 13.5);

  // 3. Lexical variety (MATTR window)
  const lexicalScore = clamp(((metrics.lexicalDiversity - 0.38) / 0.42) * 100);

  // 4. Voice directness (contractions + active voice vs stiff passive prose)
  const contractionBoost = Math.min(28, metrics.contractionRate * 10.5);
  const passivePenalty = metrics.passiveRatio * 34;
  const voiceDirectnessScore = clamp(68 + contractionBoost - passivePenalty);

  // 5. Opener variety (penalize repeated sentence starters)
  const openerRatio =
    metrics.sentenceCount > 1
      ? metrics.repeatedOpenerCount / (metrics.sentenceCount - 1)
      : 0;
  const openerVarietyScore = clamp(100 - openerRatio * 95);

  const subScores: SubScore[] = [
    {
      key: "phraseNaturalness",
      label: "Phrase originality",
      score: phraseNaturalnessScore,
      weight: 0.34,
      summary:
        flagged.length === 0
          ? "No stock transitions or overused phrases found."
          : `${flagged.length} formulaic phrase${flagged.length === 1 ? "" : "s"} caught.`,
    },
    {
      key: "burstiness",
      label: "Sentence cadence",
      score: burstinessScore,
      weight: 0.24,
      summary: `Avg ${metrics.avgSentenceLength} words/sentence, spread ±${metrics.sentenceLengthStdDev}.`,
    },
    {
      key: "voiceDirectness",
      label: "Voice & directness",
      score: voiceDirectnessScore,
      weight: 0.18,
      summary:
        metrics.passiveRatio > 0.25
          ? `${Math.round(metrics.passiveRatio * 100)}% passive sentences; contraction rate ${metrics.contractionRate}%.`
          : `Active phrasing with ${metrics.contractionRate}% contractions.`,
    },
    {
      key: "lexicalVariety",
      label: "Word variety",
      score: lexicalScore,
      weight: 0.14,
      summary: `Moving-window diversity ratio of ${metrics.lexicalDiversity}.`,
    },
    {
      key: "openerVariety",
      label: "Opener variety",
      score: openerVarietyScore,
      weight: 0.1,
      summary:
        metrics.repeatedOpenerCount === 0
          ? "Every sentence opens distinctly."
          : `${metrics.repeatedOpenerCount} repeated starter${metrics.repeatedOpenerCount === 1 ? "" : "s"} nearby.`,
    },
  ];

  const weightedTotal = subScores.reduce(
    (sum, item) => sum + item.score * item.weight,
    0,
  );
  // Heavy cliché clustering pulls the composite score down realistically even if openers differ.
  const clusterPenalty =
    flagged.length >= 4 && weightedDensity >= 7
      ? Math.min(24, (weightedDensity - 6) * 2.2)
      : 0;
  const naturalnessScore = clamp(weightedTotal - clusterPenalty);

  return {
    naturalnessScore,
    aiSignalScore: 100 - naturalnessScore,
    riskBand: classifyRisk(naturalnessScore),
    metrics,
    subScores,
    flaggedPhrases: flagged,
    sentenceDiagnostics: buildSentenceDiagnostics(
      sentences,
      flagged,
      metrics.avgSentenceLength,
    ),
  };
}
