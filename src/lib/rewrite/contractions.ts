import type { RewriteStrength, TonePreset } from "@/types/editor";

interface ContractionRule {
  pattern: RegExp;
  replacement: string;
  casualOnly?: boolean;
}

const CONTRACTION_RULES: ContractionRule[] = [
  { pattern: /\bdo not\b/gi, replacement: "don't" },
  { pattern: /\bdoes not\b/gi, replacement: "doesn't" },
  { pattern: /\bdid not\b/gi, replacement: "didn't" },
  { pattern: /\bcannot\b/gi, replacement: "can't" },
  { pattern: /\bcan not\b/gi, replacement: "can't" },
  { pattern: /\bwill not\b/gi, replacement: "won't" },
  { pattern: /\bwould not\b/gi, replacement: "wouldn't" },
  { pattern: /\bshould not\b/gi, replacement: "shouldn't" },
  { pattern: /\bcould not\b/gi, replacement: "couldn't" },
  { pattern: /\bis not\b/gi, replacement: "isn't" },
  { pattern: /\bare not\b/gi, replacement: "aren't" },
  { pattern: /\bwas not\b/gi, replacement: "wasn't" },
  { pattern: /\bwere not\b/gi, replacement: "weren't" },
  { pattern: /\bhave not\b/gi, replacement: "haven't" },
  { pattern: /\bhas not\b/gi, replacement: "hasn't" },
  { pattern: /\bit is\b/gi, replacement: "it's" },
  { pattern: /\bthat is\b/gi, replacement: "that's" },
  { pattern: /\bthere is\b/gi, replacement: "there's" },
  { pattern: /\bwe are\b/gi, replacement: "we're" },
  { pattern: /\bthey are\b/gi, replacement: "they're" },
  { pattern: /\byou are\b/gi, replacement: "you're" },
  { pattern: /\bi am\b/gi, replacement: "I'm", casualOnly: true },
  { pattern: /\bwe have\b/gi, replacement: "we've", casualOnly: true },
  { pattern: /\byou will\b/gi, replacement: "you'll", casualOnly: true },
  { pattern: /\bwe will\b/gi, replacement: "we'll", casualOnly: true },
];

function matchCase(source: string, target: string): string {
  if (/^[A-Z]/.test(source) && !target.startsWith("I'")) {
    return target.charAt(0).toUpperCase() + target.slice(1);
  }
  return target;
}

export function applyContractions(
  input: string,
  tone: TonePreset,
  strength: RewriteStrength,
): { text: string; count: number } {
  let count = 0;
  let text = input;
  const allowCasual = tone === "conversational" || strength === "deep";

  for (const rule of CONTRACTION_RULES) {
    if (rule.casualOnly && !allowCasual) continue;
    // Technical light passes stick to negative contractions for crispness.
    if (tone === "technical" && strength === "light" && !rule.replacement.endsWith("n't")) {
      continue;
    }

    text = text.replace(rule.pattern, (match) => {
      count++;
      return matchCase(match, rule.replacement);
    });
  }

  return { text, count };
}
