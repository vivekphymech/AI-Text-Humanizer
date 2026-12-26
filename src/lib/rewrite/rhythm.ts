import type { RewriteStrength, TonePreset } from "@/types/editor";

const OPENER_SWAPS: Record<string, string[]> = {
  additionally: ["Also", "On top of that"],
  also: ["Beyond that", "Plus"],
  furthermore: ["Besides", "Even better"],
  however: ["Still", "That said"],
  moreover: ["Along with that", "And"],
  this: ["That approach", "The setup"],
  these: ["Those", "Such"],
  it: ["That", "This"],
};

function lowercaseLead(segment: string): string {
  if (/^I\b/.test(segment)) return segment;
  return segment.charAt(0).toLowerCase() + segment.slice(1);
}

function capitalizeLead(segment: string): string {
  return segment.charAt(0).toUpperCase() + segment.slice(1);
}

function wordCount(segment: string): number {
  return segment.trim().split(/\s+/).filter(Boolean).length;
}

/**
 * Reshapes overly uniform or long multi-clause sentences within each paragraph
 * so rhythm (burstiness) reads more naturally without altering meaning.
 */
export function varySentenceRhythm(
  input: string,
  tone: TonePreset,
  strength: RewriteStrength,
): { text: string; splitCount: number; mergeCount: number; openerCount: number } {
  const paragraphs = input.split(/\n{2,}/);
  let splitCount = 0;
  let mergeCount = 0;
  let openerCount = 0;

  const transformedParagraphs = paragraphs.map((paragraph) => {
    // Preserve markdown headings, lists, or fenced blocks untouched
    if (/^(?:#{1,6}\s|[-*+]\s|\d+\.\s|>|__CDX_LOCK_)/.test(paragraph.trim())) {
      return paragraph;
    }

    const rawSentences = paragraph
      .split(/(?<=[.!?])\s+/)
      .map((s) => s.trim())
      .filter(Boolean);

    if (rawSentences.length === 0) return paragraph;

    // 1. Split overly long multi-clause sentences
    const afterSplits: string[] = [];
    const maxClauseWords = strength === "deep" ? 21 : 25;

    for (const sentence of rawSentences) {
      const len = wordCount(sentence);
      if (len >= maxClauseWords) {
        const semiMatch = sentence.match(/^(.{25,}?);\s+(.{18,})$/);
        if (semiMatch) {
          afterSplits.push(`${semiMatch[1].trim()}.`);
          afterSplits.push(capitalizeLead(semiMatch[2].trim()));
          splitCount++;
          continue;
        }

        const whichMatch = sentence.match(/^(.{28,}?),\s+which\s+(.{18,})$/i);
        if (whichMatch) {
          afterSplits.push(`${whichMatch[1].trim()}.`);
          const lead = tone === "conversational" ? "That " : "This ";
          afterSplits.push(`${lead}${whichMatch[2].trim()}`);
          splitCount++;
          continue;
        }

        const conjMatch = sentence.match(/^(.{30,}?),\s+(and|but|so)\s+(.{22,})$/i);
        if (conjMatch && strength !== "light") {
          const [, left, conj, right] = conjMatch;
          const nextStart =
            conj.toLowerCase() === "but"
              ? "Yet "
              : conj.toLowerCase() === "so"
                ? "So "
                : "";
          afterSplits.push(`${left.trim()}.`);
          afterSplits.push(
            nextStart ? `${nextStart}${lowercaseLead(right.trim())}` : capitalizeLead(right.trim()),
          );
          splitCount++;
          continue;
        }
      }

      afterSplits.push(sentence);
    }

    // 2. Pair occasional consecutive medium-short uniform sentences for contrast
    const afterMerges: string[] = [];
    for (let i = 0; i < afterSplits.length; i++) {
      const current = afterSplits[i];
      const next = afterSplits[i + 1];

      if (
        next &&
        strength !== "light" &&
        current.endsWith(".") &&
        !next.startsWith("__CDX_LOCK_") &&
        wordCount(current) >= 7 &&
        wordCount(current) <= 13 &&
        wordCount(next) >= 7 &&
        wordCount(next) <= 13 &&
        Math.abs(wordCount(current) - wordCount(next)) <= 2 &&
        i % 2 === 1
      ) {
        const connector = tone === "technical" ? " — " : ", and ";
        const joined =
          tone === "technical"
            ? `${current.slice(0, -1)}${connector}${lowercaseLead(next)}`
            : `${current.slice(0, -1)}${connector}${lowercaseLead(next)}`;
        afterMerges.push(joined);
        mergeCount++;
        i++;
        continue;
      }

      afterMerges.push(current);
    }

    // 3. De-duplicate repeated consecutive sentence openers
    let lastOpener = "";
    const afterOpeners = afterMerges.map((sentence, idx) => {
      const match = sentence.match(/^([A-Za-z]+)([\s,])(.*)$/);
      if (!match) return sentence;

      const [, firstWord, separator, rest] = match;
      const lower = firstWord.toLowerCase();

      if (idx > 0 && lower === lastOpener && OPENER_SWAPS[lower]) {
        const candidates = OPENER_SWAPS[lower];
        const swap = candidates[idx % candidates.length];
        openerCount++;
        lastOpener = swap.split(" ")[0].toLowerCase();
        return `${swap}${separator}${rest}`;
      }

      lastOpener = lower;
      return sentence;
    });

    return afterOpeners.join(" ");
  });

  return {
    text: transformedParagraphs.join("\n\n"),
    splitCount,
    mergeCount,
    openerCount,
  };
}
