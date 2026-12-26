import type { PatternCategory } from "@/types/editor";

export interface PatternEntry {
  phrase: string;
  pattern: RegExp;
  category: PatternCategory;
  reason: string;
  suggestion: string;
  severity: number;
}

function escapeRegExp(value: string): string {
  return value.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
}

function phraseRegex(phrase: string): RegExp {
  return new RegExp(`\\b${escapeRegExp(phrase)}\\b`, "gi");
}

function entry(
  phrase: string,
  category: PatternCategory,
  reason: string,
  suggestion: string,
  severity: number,
  customPattern?: RegExp,
): PatternEntry {
  return {
    phrase,
    pattern: customPattern ?? phraseRegex(phrase),
    category,
    reason,
    suggestion,
    severity,
  };
}

export const FORMULAIC_PATTERNS: PatternEntry[] = [
  // Hollow openers
  entry(
    "in today's fast-paced world",
    "opener",
    "Generic scene-setting opener overused in generated blog intros.",
    "Start with the specific problem or observation.",
    3,
    /\bin today['’]s (?:fast[- ]paced|ever[- ]changing|rapidly evolving|digital|modern) (?:world|landscape|era|age|environment)\b/gi,
  ),
  entry(
    "in the ever-evolving landscape",
    "opener",
    "Stock framing phrase that delays the main point.",
    "Name the concrete shift or trend directly.",
    3,
    /\bin (?:the|this) ever[- ]evolving (?:landscape|world|field|space)\b/gi,
  ),
  entry(
    "it is worth noting that",
    "filler",
    "Throat-clearing clause that adds words without meaning.",
    "State the fact directly.",
    2,
  ),
  entry(
    "it is important to note that",
    "filler",
    "Formulaic emphasis marker often placed ahead of routine points.",
    "Delete the lead-in and keep the claim.",
    2,
  ),
  entry(
    "it is crucial to understand that",
    "filler",
    "Overstates urgency instead of letting the detail carry weight.",
    "Cut the preface and make the sentence direct.",
    2,
  ),
  entry(
    "needless to say",
    "filler",
    "If it goes without saying, trim the phrase.",
    "Remove it.",
    1,
  ),
  entry(
    "when it comes to",
    "filler",
    "Common padding opener that softens topic statements.",
    "Replace with 'for' or 'with'.",
    1,
  ),
  entry(
    "plays a crucial role",
    "cliche",
    "High-frequency template phrase in synthetic summaries.",
    "Explain exactly what it does or drives.",
    2,
    /\bplays? a (?:crucial|pivotal|vital|key|essential) role\b/gi,
  ),
  entry(
    "a testament to",
    "cliche",
    "Inflated editorial cliché rarely used in natural technical or blog prose.",
    "Replace with 'proof of' or show the evidence.",
    3,
  ),
  entry(
    "game-changer",
    "cliche",
    "Overused hype term that flattens specificity.",
    "Say what specifically improved and by how much.",
    2,
    /\bgame[- ]chang(?:er|ing)\b/gi,
  ),
  entry(
    "delve into",
    "cliche",
    "Heavily flagged verb in modern style detectors.",
    "Use 'look at', 'unpack', or 'dig into'.",
    3,
    /\bdelv(?:e|es|ed|ing)(?: into)?\b/gi,
  ),
  entry(
    "tapestry",
    "cliche",
    "Decorative metaphor disproportionately favored by LLMs.",
    "Replace with 'mix', 'range', or name the parts.",
    3,
  ),
  entry(
    "pivotal",
    "cliche",
    "Stock intensifier where a simpler adjective reads more naturally.",
    "Use 'central', 'key', or 'deciding'.",
    2,
  ),
  entry(
    "leverage",
    "cliche",
    "Corporate buzzword that reads stiffly in blog writing.",
    "Use 'use', 'lean on', or 'build on'.",
    2,
    /\bleverag(?:e|es|ed|ing)\b/gi,
  ),
  entry(
    "utilize",
    "cliche",
    "Inflated synonym for 'use'.",
    "Use 'use'.",
    2,
    /\butiliz(?:e|es|ed|ing)\b/gi,
  ),
  entry(
    "seamless",
    "cliche",
    "Vague marketing adjective common in drafted copy.",
    "Describe why it feels smooth or fast.",
    2,
    /\bseamless(?:ly)?\b/gi,
  ),
  entry(
    "robust",
    "cliche",
    "Catch-all modifier that signals boilerplate text.",
    "Swap for 'reliable', 'solid', or a concrete property.",
    1,
  ),
  entry(
    "foster",
    "cliche",
    "Formal abstract verb often overused in synthetic prose.",
    "Use 'encourage', 'build', or 'support'.",
    2,
    /\bfoster(?:s|ed|ing)?\b/gi,
  ),
  entry(
    "multifaceted",
    "cliche",
    "Generic stand-in for naming the actual dimensions.",
    "Use 'layered' or list the parts directly.",
    2,
  ),
  entry(
    "comprehensive",
    "cliche",
    "Overused qualifier before nouns like guide, approach, or solution.",
    "Use 'full', 'thorough', or drop it.",
    1,
  ),
  entry(
    "navigate the complexities",
    "cliche",
    "Abstract template phrase that avoids naming the real tradeoff.",
    "Say 'handle' or name the obstacle.",
    3,
    /\bnavigat(?:e|es|ed|ing) the complexit(?:y|ies)\b/gi,
  ),
  entry(
    "unlock the potential",
    "cliche",
    "Promotional phrasing typical of generated copy.",
    "State what becomes possible.",
    3,
    /\bunlock(?:s|ed|ing)? the (?:full )?potential\b/gi,
  ),
  entry(
    "cutting-edge",
    "cliche",
    "Tired buzzword that ages quickly.",
    "Say 'modern', 'new', or name the version/method.",
    2,
    /\bcutting[- ]edge\b/gi,
  ),
  entry(
    "groundbreaking",
    "cliche",
    "Inflated superlative without concrete backing.",
    "Describe what changed first.",
    2,
  ),
  entry(
    "embark on a journey",
    "cliche",
    "Formulaic narrative filler.",
    "Replace with 'start' or 'begin'.",
    3,
    /\bembark(?:s|ed|ing)? on (?:a|this) journey\b/gi,
  ),
  entry(
    "beacon of",
    "cliche",
    "Over-dramatic stock metaphor.",
    "State the example directly.",
    3,
  ),
  entry(
    "symphony of",
    "cliche",
    "Ornate template metaphor.",
    "Use 'blend of' or list the elements.",
    3,
  ),
  entry(
    "underscore",
    "cliche",
    "High-frequency formal verb in drafted summaries.",
    "Use 'show', 'highlight', or 'point to'.",
    2,
    /\bunderscor(?:e|es|ed|ing)\b/gi,
  ),
  entry(
    "realm of",
    "cliche",
    "Unnecessarily grand framing noun.",
    "Name the field directly or use 'world of'.",
    2,
  ),
  entry(
    "paradigm shift",
    "cliche",
    "Abstract buzzphrase that rarely says anything concrete.",
    "Explain what replaced what.",
    2,
  ),
  entry(
    "synergy",
    "cliche",
    "Corporate jargon that weakens human voice.",
    "Explain how the pieces help each other.",
    2,
  ),

  // Formulaic transitions
  entry(
    "furthermore",
    "transition",
    "Heavy academic transition that piles up in drafted paragraphs.",
    "Use 'also', 'plus', or start the thought cleanly.",
    2,
  ),
  entry(
    "moreover",
    "transition",
    "Stiff connector rarely repeated in conversational blog posts.",
    "Swap for 'on top of that', 'and', or cut it.",
    2,
  ),
  entry(
    "additionally",
    "transition",
    "Mechanical list connector when used across adjacent sentences.",
    "Use 'also' or fold the detail into the sentence.",
    1,
  ),
  entry(
    "consequently",
    "transition",
    "Formal cause-effect connector.",
    "Use 'so' or 'as a result'.",
    1,
  ),
  entry(
    "nevertheless",
    "transition",
    "Stiff contrast marker for web prose.",
    "Use 'still', 'yet', or 'even so'.",
    1,
  ),
  entry(
    "subsequently",
    "transition",
    "Reads like a legal report rather than a blog.",
    "Use 'then' or 'after that'.",
    2,
  ),
  entry(
    "in order to",
    "filler",
    "Wordy infinitive lead-in.",
    "Shorten to 'to'.",
    1,
  ),
  entry(
    "due to the fact that",
    "filler",
    "Wordy causal clause.",
    "Shorten to 'because'.",
    2,
  ),
  entry(
    "a wide range of",
    "filler",
    "Vague quantifier common in padding sentences.",
    "Use 'many', 'several', or give examples.",
    1,
  ),

  // Hedges
  entry(
    "it can be argued that",
    "hedge",
    "Impersonal hedge that hides the author's point of view.",
    "Take a clear stance or attribute who argues it.",
    2,
  ),
  entry(
    "at the end of the day",
    "filler",
    "Overused wrap-up cliché.",
    "Cut it or say 'ultimately'.",
    1,
  ),

  // Conclusions
  entry(
    "in conclusion",
    "conclusion",
    "Predictable textbook sign-off flagged frequently in blog detectors.",
    "Close with your sharpest takeaway instead.",
    3,
  ),
  entry(
    "to summarize",
    "conclusion",
    "Template wrap-up marker.",
    "Drop the label and give the takeaway straight.",
    2,
    /\bto (?:summarize|sum up)\b/gi,
  ),
  entry(
    "overall,",
    "conclusion",
    "Formulaic closing transition when opening a final paragraph.",
    "Lead with the final point directly.",
    1,
    /\boverall(?=,)/gi,
  ),
];

export const CATEGORY_LABELS: Record<PatternCategory, string> = {
  opener: "Stock opener",
  cliche: "Cliché phrasing",
  transition: "Mechanical transition",
  filler: "Wordy filler",
  conclusion: "Template wrap-up",
  hedge: "Weak hedge",
};
