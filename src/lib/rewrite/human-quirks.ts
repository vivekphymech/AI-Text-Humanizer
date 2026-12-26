import type { HumanQuirksLevel, RewriteStrength, TonePreset } from "@/types/editor";

function lowercaseLead(segment: string): string {
  if (/^(?:I\b|[A-Z]{2,}\b|__CDX_LOCK_)/.test(segment)) return segment;
  return segment.charAt(0).toLowerCase() + segment.slice(1);
}

function capitalizeLead(segment: string): string {
  if (!segment || segment.startsWith("__CDX_LOCK_")) return segment;
  return segment.charAt(0).toUpperCase() + segment.slice(1);
}

function splitSentencesLite(paragraph: string): string[] {
  return paragraph
    .split(/(?<=[.!?])\s+/)
    .map((s) => s.trim())
    .filter(Boolean);
}

function countWords(text: string): number {
  return text.trim().split(/\s+/).filter(Boolean).length;
}

/**
 * Pass 2 helper: safe syntactic clause inversions that alter parse-tree shape
 * without changing factual meaning.
 */
export function applyStructuralRewiring(
  input: string,
  tone: TonePreset,
  strength: RewriteStrength,
): { text: string; count: number } {
  let count = 0;
  let text = input;

  // Break "It's not just X, it's Y" -> direct punchy contrast
  text = text.replace(
    /\b(?:It is|It['’]s) not (?:just|merely|only) ([^.,;!?\n]{3,55})[,;—-]\s*(?:it is|it['’]s)\s+([^.!?\n]{3,85})([.!?])/gi,
    (_, first: string, second: string, punct: string) => {
      count++;
      if (tone === "concise") {
        return `It's ${second.trim()}${punct}`;
      }
      return `Sure, it's ${first.trim()}. Really, it's ${second.trim()}${punct}`;
    },
  );

  // Break "not only X, but also Y" -> two beats or direct dash
  text = text.replace(
    /\bnot only ([^.;!?\n]{3,65}),?\s+but also\s+([^.!?\n]{3,75})([.!?])/gi,
    (_, left: string, right: string, punct: string) => {
      count++;
      const connector = tone === "conversational" ? " — and " : " — plus ";
      return `${left.trim()}${connector}${right.trim()}${punct}`;
    },
  );

  // Flip occasional sentence-leading dependent clauses ("Because X, Y." -> "Y because X.")
  const paragraphs = text.split(/\n{2,}/);
  const rewritten = paragraphs.map((paragraph) => {
    if (/^(?:#{1,6}\s|[-*+]\s|\d+\.\s|>|__CDX_LOCK_)/.test(paragraph.trim())) {
      return paragraph;
    }

    const sentences = splitSentencesLite(paragraph);
    const updated = sentences.map((sentence, idx) => {
      const words = countWords(sentence);
      if (words < 10 || words > 28) return sentence;

      // Only invert some sentences so the paragraph doesn't become repetitive
      if (strength === "light" && idx % 2 === 1) return sentence;

      const althoughMatch = sentence.match(/^Although\s+([^,]{8,60}),\s+([^.!?]{8,90})([.!?])$/);
      if (althoughMatch) {
        count++;
        const [, clauseA, clauseB, punct] = althoughMatch;
        return `${capitalizeLead(clauseA.trim())}. Still, ${lowercaseLead(clauseB.trim())}${punct}`;
      }

      const whenMatch = sentence.match(/^When\s+([^,]{10,55}),\s+([^.!?]{10,85})([.!?])$/);
      if (whenMatch && idx > 0 && strength !== "light") {
        count++;
        const [, clauseA, clauseB, punct] = whenMatch;
        return `${capitalizeLead(clauseB.trim())} when ${lowercaseLead(clauseA.trim())}${punct}`;
      }

      const becauseMatch = sentence.match(/^Because\s+([^,]{10,55}),\s+([^.!?]{10,85})([.!?])$/);
      if (becauseMatch && idx > 0) {
        count++;
        const [, clauseA, clauseB, punct] = becauseMatch;
        return `${capitalizeLead(clauseB.trim())} because ${lowercaseLead(clauseA.trim())}${punct}`;
      }

      return sentence;
    });

    return updated.join(" ");
  });

  return { text: rewritten.join("\n\n"), count };
}

/**
 * Pass 3 helper: introduces tasteful, real-writer habits (NOT typos or Unicode tricks):
 * - Occasional natural conjunction openers ("And", "But", "So")
 * - Crisp rhythmic contrasts / parenthetical micro-asides
 * - Drops robotic template polish
 */
export function applyHumanQuirks(
  input: string,
  tone: TonePreset,
  quirks: HumanQuirksLevel,
  passNumber = 1,
): { text: string; count: number } {
  if (quirks === "off") return { text: input, count: 0 };

  let count = 0;
  const paragraphs = input.split(/\n{2,}/);

  const transformed = paragraphs.map((paragraph, pIdx) => {
    if (/^(?:#{1,6}\s|[-*+]\s|\d+\.\s|>|__CDX_LOCK_)/.test(paragraph.trim())) {
      return paragraph;
    }

    const sentences = splitSentencesLite(paragraph);
    if (sentences.length === 0) return paragraph;

    const out = sentences.map((sentence, sIdx) => {
      let current = sentence;

      // 1. Replace stiff sentence openers with natural conjunction starters occasionally
      if (sIdx > 0) {
        if (/^Also,\s+/.test(current) && (sIdx + pIdx + passNumber) % 2 === 0) {
          const replacement =
            tone === "technical" && quirks === "natural" ? "Plus, " : "And ";
          current = current.replace(/^Also,\s+/, replacement);
          count++;
        } else if (/^However,\s+/.test(current)) {
          const replacement =
            quirks === "bold" || tone === "conversational" ? "But " : "Still, ";
          current = current.replace(/^However,\s+/, replacement);
          count++;
        } else if (/^Yet\s+/.test(current) && (sIdx + pIdx) % 2 === 1 && quirks === "bold") {
          current = current.replace(/^Yet\s+/, "But ");
          count++;
        } else if (/^As a result,\s+/.test(current)) {
          current = current.replace(/^As a result,\s+/, "So ");
          count++;
        }
      }

      // 2. Break overly smooth "Whether you're X or Y, Z" framing
      const whetherMatch = current.match(
        /^Whether you(?: are|['’]re)\s+([^,]{3,45})\s+or\s+([^,]{3,45}),\s+(.+)$/i,
      );
      if (whetherMatch) {
        const [, a, b, rest] = whetherMatch;
        current =
          tone === "concise"
            ? capitalizeLead(rest.trim())
            : `Even if you're ${a.trim()} (or ${b.trim()}), ${lowercaseLead(rest.trim())}`;
        count++;
      }

      // 3. Turn one overly formal mid-sentence parenthetical into a lighter dash aside in bold mode
      if (
        quirks === "bold" &&
        tone !== "technical" &&
        sIdx === sentences.length - 1 &&
        countWords(current) >= 16 &&
        !current.includes("—") &&
        !current.includes("(") &&
        passNumber >= 2
      ) {
        const pivot = current.match(/^([^,]{18,90}),\s+(which\s+[^.!?]{8,60})([.!?])$/i);
        if (pivot) {
          current = `${pivot[1].trim()}. ${capitalizeLead(pivot[2].replace(/^which\s+/i, "That "))}${pivot[3]}`;
          count++;
        }
      }

      // 4. Trim formal trailing "in general." / "as well." bloat occasionally
      if (tone === "conversational" || quirks === "bold") {
        if (/\bin general([.!?])$/i.test(current)) {
          current = current.replace(/\s*\bin general([.!?])$/i, " (usually)$1");
          count++;
        }
      }

      // 5. Ensure first-sentence tone punch on bold conversational/editorial drafts
      if (
        quirks === "bold" &&
        pIdx > 0 &&
        sIdx === 0 &&
        countWords(current) >= 14 &&
        !/^(?:Look,|Honestly,|Thing is,|Here['’]s|And |But |So |Still,|__CDX_LOCK_)/.test(
          current,
        ) &&
        tone === "conversational"
      ) {
        current = `Here's the thing: ${lowercaseLead(current)}`;
        count++;
      }

      // 6. Break uniform long triple-clause tail into a crisp short punch sentence
      if (
        (quirks === "bold" || passNumber >= 3) &&
        sIdx > 0 &&
        countWords(current) >= 19 &&
        current.includes(", and that ")
      ) {
        current = current.replace(/,\s+and that\s+/i, ". That ");
        count++;
      }

      return current;
    });

    return out.join(" ");
  });

  return { text: transformed.join("\n\n"), count };
}
