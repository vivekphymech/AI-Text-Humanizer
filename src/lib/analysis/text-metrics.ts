import type { TextMetrics } from "@/types/editor";

const ABBREVIATIONS = new Set([
  "mr",
  "mrs",
  "ms",
  "dr",
  "prof",
  "sr",
  "jr",
  "vs",
  "etc",
  "e.g",
  "i.e",
  "fig",
  "no",
  "vol",
  "inc",
  "ltd",
  "approx",
]);

const PASSIVE_AUXILIARIES = new Set([
  "am",
  "is",
  "are",
  "was",
  "were",
  "be",
  "been",
  "being",
]);

const IRREGULAR_PARTICIPLES = new Set([
  "built",
  "chosen",
  "done",
  "driven",
  "found",
  "given",
  "known",
  "made",
  "paid",
  "put",
  "read",
  "seen",
  "sent",
  "set",
  "shown",
  "taken",
  "told",
  "written",
  "kept",
  "left",
  "run",
  "held",
  "brought",
]);

const CONTRACTION_PATTERN = /\b[a-z]+['’](?:t|s|re|ve|ll|d|m)\b/gi;

export interface RawSentence {
  text: string;
  startIndex: number;
  endIndex: number;
  words: string[];
}

export function splitParagraphs(text: string): string[] {
  return text
    .split(/\n\s*\n+/)
    .map((block) => block.trim())
    .filter(Boolean);
}

export function splitSentences(text: string): RawSentence[] {
  const sentences: RawSentence[] = [];
  const length = text.length;
  let start = 0;

  for (let i = 0; i < length; i++) {
    const ch = text[i];
    const isEndPunct = ch === "." || ch === "!" || ch === "?";
    const isDoubleNewline = ch === "\n" && text[i + 1] === "\n";

    if (!isEndPunct && !isDoubleNewline) continue;

    if (isEndPunct) {
      const next = text[i + 1];
      // Decimal numbers or URLs / versions like 2.0 or example.com
      if (next && /[\w]/.test(next)) continue;

      const preceding = text.slice(Math.max(0, i - 10), i);
      const lastToken = preceding.split(/\s+/).pop()?.toLowerCase() ?? "";
      if (ch === "." && (ABBREVIATIONS.has(lastToken) || /^[a-z]$/.test(lastToken))) {
        continue;
      }

      // Advance past closing quotes/parentheses
      let end = i + 1;
      while (end < length && /["'”’)\]]/.test(text[end])) {
        end++;
      }

      const slice = text.slice(start, end).trim();
      if (slice.length > 0) {
        const leadingTrim = text.slice(start, end).indexOf(slice);
        const absStart = start + Math.max(0, leadingTrim);
        sentences.push({
          text: slice,
          startIndex: absStart,
          endIndex: absStart + slice.length,
          words: extractWords(slice),
        });
      }
      start = end;
      i = end - 1;
    } else if (isDoubleNewline) {
      const slice = text.slice(start, i).trim();
      if (slice.length > 0) {
        const leadingTrim = text.slice(start, i).indexOf(slice);
        const absStart = start + Math.max(0, leadingTrim);
        sentences.push({
          text: slice,
          startIndex: absStart,
          endIndex: absStart + slice.length,
          words: extractWords(slice),
        });
      }
      start = i + 2;
      i++;
    }
  }

  const tail = text.slice(start).trim();
  if (tail.length > 0) {
    const leadingTrim = text.slice(start).indexOf(tail);
    const absStart = start + Math.max(0, leadingTrim);
    sentences.push({
      text: tail,
      startIndex: absStart,
      endIndex: absStart + tail.length,
      words: extractWords(tail),
    });
  }

  return sentences;
}

export function extractWords(text: string): string[] {
  const matches = text.match(/[A-Za-z0-9]+(?:['’-][A-Za-z0-9]+)*/g);
  return matches ?? [];
}

export function countSyllables(word: string): number {
  const clean = word.toLowerCase().replace(/[^a-z]/g, "");
  if (clean.length === 0) return 0;
  if (clean.length <= 3) return 1;

  const trimmed = clean
    .replace(/(?:[^laeiouy]es|ed|[^laeiouy]e)$/, "")
    .replace(/^y/, "");
  const groups = trimmed.match(/[aeiouy]{1,2}/g);
  return Math.max(1, groups ? groups.length : 1);
}

/**
 * Moving-Average Type-Token Ratio (window = 42 words) prevents long essays
 * from artificially scoring lower on lexical diversity than short paragraphs.
 */
function computeLexicalDiversity(words: string[]): number {
  const normalized = words
    .map((w) => w.toLowerCase().replace(/^[^a-z]+|[^a-z]+$/g, ""))
    .filter((w) => w.length > 0);

  if (normalized.length === 0) return 0;
  const windowSize = 42;

  if (normalized.length <= windowSize) {
    return new Set(normalized).size / normalized.length;
  }

  let totalRatio = 0;
  let windows = 0;
  for (let i = 0; i <= normalized.length - windowSize; i += 4) {
    const slice = normalized.slice(i, i + windowSize);
    totalRatio += new Set(slice).size / windowSize;
    windows++;
  }
  return windows > 0 ? totalRatio / windows : 0;
}

export function isLikelyPassive(sentence: RawSentence): boolean {
  const words = sentence.words.map((w) => w.toLowerCase());
  for (let i = 0; i < words.length - 1; i++) {
    if (!PASSIVE_AUXILIARIES.has(words[i])) continue;
    const next = words[i + 1];
    const afterNext = words[i + 2];
    const candidate = next === "not" || next === "often" || next === "usually" ? afterNext : next;
    if (!candidate) continue;
    if (
      IRREGULAR_PARTICIPLES.has(candidate) ||
      (candidate.length > 4 && candidate.endsWith("ed"))
    ) {
      return true;
    }
  }
  return false;
}

export function countRepeatedOpeners(sentences: RawSentence[]): number {
  let repeated = 0;
  const prevOpeners: string[] = [];

  for (const sentence of sentences) {
    const first = sentence.words[0]?.toLowerCase() ?? "";
    if (!first) continue;

    // Penalize consecutive repeats and heavy clustering in recent 3 sentences
    const recent = prevOpeners.slice(-3);
    if (recent.includes(first)) {
      repeated++;
    }
    prevOpeners.push(first);
  }
  return repeated;
}

export function computeTextMetrics(text: string): {
  metrics: TextMetrics;
  sentences: RawSentence[];
  words: string[];
} {
  const sentences = splitSentences(text);
  const words = extractWords(text);
  const paragraphs = splitParagraphs(text);

  const wordCount = words.length;
  const charCount = text.length;
  const paragraphCount = Math.max(1, paragraphs.length);

  const sentenceLengths = sentences.map((s) => s.words.length).filter((n) => n > 0);
  const avgSentenceLength =
    sentenceLengths.length > 0
      ? sentenceLengths.reduce((sum, n) => sum + n, 0) / sentenceLengths.length
      : 0;

  const variance =
    sentenceLengths.length > 1
      ? sentenceLengths.reduce((sum, n) => sum + (n - avgSentenceLength) ** 2, 0) /
        sentenceLengths.length
      : 0;
  const sentenceLengthStdDev = Math.sqrt(variance);
  const burstinessRatio =
    avgSentenceLength > 0 ? sentenceLengthStdDev / avgSentenceLength : 0;

  const lexicalDiversity = computeLexicalDiversity(words);
  const contractions = text.match(CONTRACTION_PATTERN)?.length ?? 0;
  const contractionRate = wordCount > 0 ? (contractions / wordCount) * 100 : 0;

  const passiveCount = sentences.filter(isLikelyPassive).length;
  const passiveRatio = sentences.length > 0 ? passiveCount / sentences.length : 0;

  const repeatedOpenerCount = countRepeatedOpeners(sentences);

  const totalSyllables = words.reduce((sum, w) => sum + countSyllables(w), 0);
  const syllablesPerWord = wordCount > 0 ? totalSyllables / wordCount : 0;

  const rawEase = 206.835 - 1.015 * avgSentenceLength - 84.6 * syllablesPerWord;
  const fleschReadingEase =
    wordCount === 0 ? 0 : Math.round(Math.max(0, Math.min(100, rawEase)));

  const rawGrade = 0.39 * avgSentenceLength + 11.8 * syllablesPerWord - 15.59;
  const fleschKincaidGrade =
    wordCount === 0 ? 0 : Number(Math.max(1, Math.min(18, rawGrade)).toFixed(1));

  const readingTimeMinutes =
    wordCount === 0 ? 0 : Number(Math.max(0.1, wordCount / 225).toFixed(1));

  return {
    metrics: {
      wordCount,
      charCount,
      sentenceCount: sentences.length,
      paragraphCount,
      readingTimeMinutes,
      avgSentenceLength: Number(avgSentenceLength.toFixed(1)),
      sentenceLengthStdDev: Number(sentenceLengthStdDev.toFixed(1)),
      burstinessRatio: Number(burstinessRatio.toFixed(2)),
      lexicalDiversity: Number(lexicalDiversity.toFixed(2)),
      contractionRate: Number(contractionRate.toFixed(2)),
      passiveRatio: Number(passiveRatio.toFixed(2)),
      repeatedOpenerCount,
      fleschReadingEase,
      fleschKincaidGrade,
    },
    sentences,
    words,
  };
}
