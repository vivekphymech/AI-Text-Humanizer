import type { MeaningReport } from "@/types/editor";
import { extractWords } from "./text-metrics";

const STOPWORDS = new Set([
  "a", "an", "the", "and", "or", "but", "if", "then", "else", "when", "where",
  "while", "for", "of", "to", "in", "on", "at", "by", "with", "from", "as",
  "into", "about", "after", "before", "between", "through", "during", "without",
  "within", "over", "under", "again", "further", "once", "here", "there", "all",
  "any", "both", "each", "few", "more", "most", "other", "some", "such", "no",
  "nor", "not", "only", "own", "same", "so", "than", "too", "very", "just",
  "can", "will", "would", "could", "should", "may", "might", "must", "shall",
  "do", "does", "did", "done", "is", "am", "are", "was", "were", "be", "been",
  "being", "have", "has", "had", "it", "its", "this", "that", "these", "those",
  "they", "them", "their", "we", "us", "our", "you", "your", "he", "him", "his",
  "she", "her", "i", "me", "my", "who", "whom", "which", "what", "how", "why",
  "also", "still", "yet", "plus", "even", "now", "well", "really", "actually",
  "simply", "clearly", "basically", "generally", "often", "usually", "always",
  "never", "however", "moreover", "furthermore", "additionally", "consequently",
  "nevertheless", "subsequently", "therefore", "thus", "hence", "overall",
  "because", "since", "though", "although", "whether", "thing", "things", "way",
  "ways", "make", "makes", "made", "get", "gets", "got", "use", "uses", "used",
  "using", "utilize", "utilizes", "utilized", "utilizing", "leverage", "leverages",
  "leveraged", "leveraging", "play", "plays", "role", "crucial", "pivotal",
  "vital", "essential", "key", "important", "worth", "noting", "note", "order",
  "fact", "due", "wide", "range", "end", "day", "today", "world", "landscape",
  "modern", "digital", "fast", "paced", "ever", "evolving", "changing", "rapidly",
  "seamless", "seamlessly", "robust", "comprehensive", "cutting", "edge",
  "groundbreaking", "tapestry", "testament", "game", "changer", "changing",
  "unlock", "potential", "full", "delve", "delves", "delved", "delving",
  "navigate", "complexities", "foster", "synergy", "paradigm", "shift",
  "streamline", "elevate", "empower", "holistic", "myriad", "plethora",
  "conclusion", "summarize", "sum", "put", "short", "bottom", "line", "like",
  "keep", "mind", "right", "beyond", "top", "honestly", "look", "say", "means",
  "mean", "need", "needs", "help", "helps", "work", "works", "good", "better",
  "best", "many", "several", "plenty", "multiple", "much", "lot", "lots",
  "don", "doesn", "didn", "can", "won", "wouldn", "shouldn", "couldn", "isn",
  "aren", "wasn", "weren", "haven", "hasn", "re", "ve", "ll", "m",
]);

function lightStem(word: string): string {
  const clean = word.toLowerCase().replace(/[^a-z0-9]/g, "");
  if (clean.length <= 3) return clean;
  if (clean.endsWith("ies") && clean.length > 4) return `${clean.slice(0, -3)}y`;
  if (clean.endsWith("ing") && clean.length > 5) return clean.slice(0, -3);
  if (clean.endsWith("ed") && clean.length > 4) return clean.slice(0, -2);
  if (clean.endsWith("es") && clean.length > 4) return clean.slice(0, -2);
  if (clean.endsWith("s") && !clean.endsWith("ss") && clean.length > 3) return clean.slice(0, -1);
  if (clean.endsWith("ly") && clean.length > 4) return clean.slice(0, -2);
  return clean;
}

function extractContentStems(text: string): Set<string> {
  const stems = new Set<string>();
  for (const raw of extractWords(text)) {
    const parts = raw.toLowerCase().split(/['’]/);
    const base = parts[0] ?? "";
    if (base.length < 3 || STOPWORDS.has(base)) continue;
    const stemmed = lightStem(base);
    if (stemmed.length >= 3 && !STOPWORDS.has(stemmed)) {
      stems.add(stemmed);
    }
  }
  return stems;
}

/**
 * Extracts exact numeric / version / currency / code / URL literals so our
 * meaning gate verifies factual tokens weren't dropped or altered.
 */
export function extractFactualTokens(text: string): string[] {
  const matches = new Set<string>();
  const patterns = [
    /```[\s\S]*?```/g,
    /`[^`\n]+`/g,
    /https?:\/\/[^\s)>"']+/g,
    /"[^"\n]{2,120}"/g,
    /\$\d+(?:,\d{3})*(?:\.\d+)?[KMBkmb]?/g,
    /\b\d+(?:\.\d+)?%/g,
    /\bv?\d+\.\d+(?:\.\d+)?\b/g,
    /\b(?:19|20)\d{2}\b/g,
    /\bp\d{2}\b/g,
    /\b\d+(?:,\d{3})+(?:\.\d+)?\b/g,
  ];

  for (const pattern of patterns) {
    const found = text.match(pattern);
    if (!found) continue;
    for (const token of found) {
      matches.add(token);
    }
  }

  return [...matches];
}

export interface MeaningCheckOptions {
  minRetentionScore?: number;
  strictLockedTokens?: boolean;
  extraLockedTokens?: string[];
}

export function computeMeaningRetention(
  original: string,
  revised: string,
  options: MeaningCheckOptions = {},
): MeaningReport {
  const minRetentionScore = options.minRetentionScore ?? 65;
  const strictLockedTokens = options.strictLockedTokens ?? true;

  const origTrim = original.trim();
  const revTrim = revised.trim();

  if (!origTrim || !revTrim) {
    return {
      retentionScore: origTrim === revTrim ? 100 : 0,
      lockedTotal: 0,
      lockedPreserved: 0,
      keywordOverlap: origTrim === revTrim ? 100 : 0,
      lengthRatio: origTrim ? 0 : 1,
      passed: origTrim === revTrim,
    };
  }

  const origWords = extractWords(origTrim).length;
  const revWords = extractWords(revTrim).length;
  const lengthRatio = origWords > 0 ? Number((revWords / origWords).toFixed(2)) : 1;

  // 1. Locked factual token check
  const lockedSet = new Set([
    ...extractFactualTokens(origTrim),
    ...(options.extraLockedTokens ?? []),
  ]);
  const lockedTokens = [...lockedSet].filter(Boolean);
  let lockedPreserved = 0;
  for (const token of lockedTokens) {
    if (revTrim.includes(token)) {
      lockedPreserved++;
    }
  }
  const lockedRatio = lockedTokens.length > 0 ? lockedPreserved / lockedTokens.length : 1;

  // 2. Content-stem recall (how many core topic concepts from the original survived)
  const origStems = extractContentStems(origTrim);
  const revStems = extractContentStems(revTrim);

  let matched = 0;
  for (const stem of origStems) {
    if (revStems.has(stem)) {
      matched++;
      continue;
    }
    // Prefix soft match helps when paraphrasing shifts verb/noun form (e.g. "cache"/"caching")
    const prefix = stem.slice(0, Math.min(4, stem.length));
    if (prefix.length >= 4) {
      for (const revStem of revStems) {
        if (revStem.startsWith(prefix)) {
          matched += 0.85;
          break;
        }
      }
    }
  }

  const recall = origStems.size > 0 ? Math.min(1, matched / origStems.size) : 1;
  const keywordOverlap = Math.round(recall * 100);

  // 3. Length drift penalty (prevent deleting half a blog or hallucinating fluff)
  let lengthScore = 100;
  if (lengthRatio < 0.6) {
    lengthScore = Math.max(0, 100 - (0.6 - lengthRatio) * 180);
  } else if (lengthRatio > 1.42) {
    lengthScore = Math.max(0, 100 - (lengthRatio - 1.42) * 140);
  } else if (lengthRatio < 0.72) {
    lengthScore = Math.round(100 - (0.72 - lengthRatio) * 70);
  } else if (lengthRatio > 1.28) {
    lengthScore = Math.round(100 - (lengthRatio - 1.28) * 65);
  }

  const composite =
    lockedRatio * 100 * 0.42 + keywordOverlap * 0.4 + lengthScore * 0.18;
  const retentionScore = Math.max(0, Math.min(100, Math.round(composite)));

  const allLockedKept = !strictLockedTokens || lockedPreserved === lockedTokens.length;
  const saneLength = lengthRatio >= 0.5 && lengthRatio <= 1.65;
  const passed = allLockedKept && saneLength && retentionScore >= minRetentionScore;

  return {
    retentionScore,
    lockedTotal: lockedTokens.length,
    lockedPreserved,
    keywordOverlap,
    lengthRatio,
    passed,
  };
}
