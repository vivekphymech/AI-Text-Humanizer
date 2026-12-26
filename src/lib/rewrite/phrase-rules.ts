import type { RewriteStrength, TonePreset } from "@/types/editor";

interface ReplacementRule {
  category: "opener" | "cliche" | "transition" | "filler" | "conclusion" | "hedge";
  label: string;
  pattern: RegExp;
  minStrength: RewriteStrength;
  variants: Record<TonePreset, string[]>;
}

const STRENGTH_RANK: Record<RewriteStrength, number> = {
  light: 1,
  balanced: 2,
  deep: 3,
};

function preserveCase(source: string, replacement: string): string {
  if (!replacement) return replacement;
  if (source === source.toUpperCase() && /[A-Z]/.test(source)) {
    return replacement.toUpperCase();
  }
  if (/^[A-Z]/.test(source)) {
    return replacement.charAt(0).toUpperCase() + replacement.slice(1);
  }
  return replacement;
}

const RULES: ReplacementRule[] = [
  // Openers & throat clearing
  {
    category: "opener",
    label: "Trimmed stock openers",
    pattern:
      /\bin today['’]s (?:fast[- ]paced|ever[- ]changing|rapidly evolving|digital|modern) (?:world|landscape|era|age|environment),?\s*/gi,
    minStrength: "light",
    variants: {
      editorial: ["", "Today, "],
      conversational: ["", "Right now, "],
      technical: ["", "Today, "],
      concise: [""],
    },
  },
  {
    category: "opener",
    label: "Trimmed stock openers",
    pattern:
      /\bin (?:the|this) ever[- ]evolving (?:landscape|world|field|space),?\s*/gi,
    minStrength: "light",
    variants: {
      editorial: ["As things shift, ", ""],
      conversational: ["With how fast things change, ", ""],
      technical: ["As systems evolve, ", ""],
      concise: [""],
    },
  },
  {
    category: "filler",
    label: "Cut wordy lead-ins",
    pattern: /\bit is (?:worth noting|important to note|important to remember|crucial to understand) that\s+/gi,
    minStrength: "light",
    variants: {
      editorial: [""],
      conversational: ["Keep in mind: ", ""],
      technical: ["Note that ", ""],
      concise: [""],
    },
  },
  {
    category: "hedge",
    label: "Strengthened hedges",
    pattern: /\bit can be argued that\s+/gi,
    minStrength: "light",
    variants: {
      editorial: [""],
      conversational: [""],
      technical: ["In practice, "],
      concise: [""],
    },
  },
  {
    category: "filler",
    label: "Cut wordy lead-ins",
    pattern: /\bneedless to say,?\s*/gi,
    minStrength: "light",
    variants: {
      editorial: [""],
      conversational: [""],
      technical: [""],
      concise: [""],
    },
  },
  {
    category: "filler",
    label: "Cut wordy lead-ins",
    pattern: /\bat the end of the day,?\s*/gi,
    minStrength: "balanced",
    variants: {
      editorial: ["Ultimately, ", ""],
      conversational: ["Really, ", ""],
      technical: ["In practice, ", ""],
      concise: [""],
    },
  },
  {
    category: "filler",
    label: "Tightened phrasing",
    pattern: /\bwhen it comes to\b/gi,
    minStrength: "balanced",
    variants: {
      editorial: ["for", "with"],
      conversational: ["for", "with"],
      technical: ["for", "when handling"],
      concise: ["for"],
    },
  },
  {
    category: "filler",
    label: "Tightened phrasing",
    pattern: /\bdue to the fact that\b/gi,
    minStrength: "light",
    variants: {
      editorial: ["because"],
      conversational: ["because"],
      technical: ["because"],
      concise: ["because"],
    },
  },
  {
    category: "filler",
    label: "Tightened phrasing",
    pattern: /\bin order to\b/gi,
    minStrength: "light",
    variants: {
      editorial: ["to"],
      conversational: ["to"],
      technical: ["to"],
      concise: ["to"],
    },
  },
  {
    category: "filler",
    label: "Tightened phrasing",
    pattern: /\ba wide range of\b/gi,
    minStrength: "balanced",
    variants: {
      editorial: ["many", "several"],
      conversational: ["plenty of", "all kinds of"],
      technical: ["multiple", "several"],
      concise: ["many"],
    },
  },

  // Clichés & synthetic vocabulary
  {
    category: "cliche",
    label: "Replaced cliché phrasing",
    pattern: /\bdelves into\b/gi,
    minStrength: "light",
    variants: {
      editorial: ["explores", "looks at"],
      conversational: ["digs into", "looks at"],
      technical: ["examines", "walks through"],
      concise: ["covers", "examines"],
    },
  },
  {
    category: "cliche",
    label: "Replaced cliché phrasing",
    pattern: /\bdelved into\b/gi,
    minStrength: "light",
    variants: {
      editorial: ["explored", "looked at"],
      conversational: ["dug into", "looked at"],
      technical: ["examined", "walked through"],
      concise: ["covered"],
    },
  },
  {
    category: "cliche",
    label: "Replaced cliché phrasing",
    pattern: /\bdelving into\b/gi,
    minStrength: "light",
    variants: {
      editorial: ["exploring", "looking at"],
      conversational: ["digging into", "looking at"],
      technical: ["examining", "walking through"],
      concise: ["covering"],
    },
  },
  {
    category: "cliche",
    label: "Replaced cliché phrasing",
    pattern: /\bdelve into\b/gi,
    minStrength: "light",
    variants: {
      editorial: ["explore", "look at"],
      conversational: ["dig into", "look at"],
      technical: ["examine", "walk through"],
      concise: ["cover", "examine"],
    },
  },
  {
    category: "cliche",
    label: "Replaced cliché phrasing",
    pattern: /\bdelve\b/gi,
    minStrength: "light",
    variants: {
      editorial: ["look"],
      conversational: ["dig"],
      technical: ["inspect"],
      concise: ["look"],
    },
  },
  {
    category: "cliche",
    label: "Replaced cliché phrasing",
    pattern: /\bplays a (?:crucial|pivotal|vital|essential|key) role in\b/gi,
    minStrength: "light",
    variants: {
      editorial: ["shapes", "matters for"],
      conversational: ["drives", "makes a real difference in"],
      technical: ["controls", "directly affects"],
      concise: ["drives"],
    },
  },
  {
    category: "cliche",
    label: "Replaced cliché phrasing",
    pattern: /\bplay a (?:crucial|pivotal|vital|essential|key) role in\b/gi,
    minStrength: "light",
    variants: {
      editorial: ["shape", "matter for"],
      conversational: ["drive", "make a real difference in"],
      technical: ["control", "directly affect"],
      concise: ["drive"],
    },
  },
  {
    category: "cliche",
    label: "Replaced cliché phrasing",
    pattern: /\bplays a (?:crucial|pivotal|vital|essential|key) role\b/gi,
    minStrength: "light",
    variants: {
      editorial: ["matters deeply", "carries real weight"],
      conversational: ["makes a big difference", "really matters"],
      technical: ["is central", "directly matters"],
      concise: ["matters"],
    },
  },
  {
    category: "cliche",
    label: "Replaced cliché phrasing",
    pattern: /\bplay a (?:crucial|pivotal|vital|essential|key) role\b/gi,
    minStrength: "light",
    variants: {
      editorial: ["matter deeply", "carry real weight"],
      conversational: ["make a big difference", "really matter"],
      technical: ["are central", "directly matter"],
      concise: ["matter"],
    },
  },
  {
    category: "cliche",
    label: "Replaced cliché phrasing",
    pattern: /\ba testament to\b/gi,
    minStrength: "light",
    variants: {
      editorial: ["proof of", "a clear sign of"],
      conversational: ["proof of"],
      technical: ["evidence of"],
      concise: ["proof of"],
    },
  },
  {
    category: "cliche",
    label: "Replaced cliché phrasing",
    pattern: /\bgame[- ]chang(?:er|ing)\b/gi,
    minStrength: "light",
    variants: {
      editorial: ["major shift", "turning point"],
      conversational: ["big deal", "huge upgrade"],
      technical: ["significant improvement", "step forward"],
      concise: ["major shift"],
    },
  },
  {
    category: "cliche",
    label: "Replaced cliché phrasing",
    pattern: /\btapestry\b/gi,
    minStrength: "light",
    variants: {
      editorial: ["mix", "blend"],
      conversational: ["mix"],
      technical: ["combination", "set"],
      concise: ["mix"],
    },
  },
  {
    category: "cliche",
    label: "Replaced cliché phrasing",
    pattern: /\bpivotal\b/gi,
    minStrength: "balanced",
    variants: {
      editorial: ["central", "deciding"],
      conversational: ["key", "big"],
      technical: ["core", "critical"],
      concise: ["key"],
    },
  },
  {
    category: "cliche",
    label: "Replaced cliché phrasing",
    pattern: /\butilizes\b/gi,
    minStrength: "light",
    variants: {
      editorial: ["uses"],
      conversational: ["uses"],
      technical: ["uses"],
      concise: ["uses"],
    },
  },
  {
    category: "cliche",
    label: "Replaced cliché phrasing",
    pattern: /\butilized\b/gi,
    minStrength: "light",
    variants: {
      editorial: ["used"],
      conversational: ["used"],
      technical: ["used"],
      concise: ["used"],
    },
  },
  {
    category: "cliche",
    label: "Replaced cliché phrasing",
    pattern: /\butilizing\b/gi,
    minStrength: "light",
    variants: {
      editorial: ["using"],
      conversational: ["using"],
      technical: ["using"],
      concise: ["using"],
    },
  },
  {
    category: "cliche",
    label: "Replaced cliché phrasing",
    pattern: /\butilize\b/gi,
    minStrength: "light",
    variants: {
      editorial: ["use"],
      conversational: ["use"],
      technical: ["use"],
      concise: ["use"],
    },
  },
  {
    category: "cliche",
    label: "Replaced cliché phrasing",
    pattern: /\bleveraging\b/gi,
    minStrength: "balanced",
    variants: {
      editorial: ["using", "drawing on"],
      conversational: ["using", "leaning on"],
      technical: ["using", "building on"],
      concise: ["using"],
    },
  },
  {
    category: "cliche",
    label: "Replaced cliché phrasing",
    pattern: /\bleveraged\b/gi,
    minStrength: "balanced",
    variants: {
      editorial: ["used"],
      conversational: ["used"],
      technical: ["used"],
      concise: ["used"],
    },
  },
  {
    category: "cliche",
    label: "Replaced cliché phrasing",
    pattern: /\bleverages\b/gi,
    minStrength: "balanced",
    variants: {
      editorial: ["uses", "draws on"],
      conversational: ["uses", "leans on"],
      technical: ["uses"],
      concise: ["uses"],
    },
  },
  {
    category: "cliche",
    label: "Replaced cliché phrasing",
    pattern: /\bleverage\b/gi,
    minStrength: "balanced",
    variants: {
      editorial: ["use", "draw on"],
      conversational: ["use", "lean on"],
      technical: ["use"],
      concise: ["use"],
    },
  },
  {
    category: "cliche",
    label: "Replaced cliché phrasing",
    pattern: /\bseamlessly\b/gi,
    minStrength: "light",
    variants: {
      editorial: ["smoothly", "cleanly"],
      conversational: ["smoothly", "easily"],
      technical: ["cleanly", "without friction"],
      concise: ["smoothly"],
    },
  },
  {
    category: "cliche",
    label: "Replaced cliché phrasing",
    pattern: /\bseamless\b/gi,
    minStrength: "light",
    variants: {
      editorial: ["smooth", "direct"],
      conversational: ["smooth", "easy"],
      technical: ["clean", "low-friction"],
      concise: ["smooth"],
    },
  },
  {
    category: "cliche",
    label: "Replaced cliché phrasing",
    pattern: /\brobust\b/gi,
    minStrength: "balanced",
    variants: {
      editorial: ["dependable", "solid"],
      conversational: ["solid", "sturdy"],
      technical: ["reliable", "resilient"],
      concise: ["solid"],
    },
  },
  {
    category: "cliche",
    label: "Replaced cliché phrasing",
    pattern: /\bfoster(?:ing)?\b/gi,
    minStrength: "balanced",
    variants: {
      editorial: ["build", "encourage"],
      conversational: ["build", "spark"],
      technical: ["support", "enable"],
      concise: ["build"],
    },
  },
  {
    category: "cliche",
    label: "Replaced cliché phrasing",
    pattern: /\bmultifaceted\b/gi,
    minStrength: "light",
    variants: {
      editorial: ["layered", "varied"],
      conversational: ["complex", "layered"],
      technical: ["multi-part", "layered"],
      concise: ["layered"],
    },
  },
  {
    category: "cliche",
    label: "Replaced cliché phrasing",
    pattern: /\bcomprehensive\b/gi,
    minStrength: "balanced",
    variants: {
      editorial: ["thorough", "full"],
      conversational: ["complete", "full"],
      technical: ["complete", "end-to-end"],
      concise: ["full"],
    },
  },
  {
    category: "cliche",
    label: "Replaced cliché phrasing",
    pattern: /\bnavigates the complexit(?:y|ies) of\b/gi,
    minStrength: "light",
    variants: {
      editorial: ["handles", "works through"],
      conversational: ["deals with", "sorts through"],
      technical: ["manages", "handles"],
      concise: ["handles"],
    },
  },
  {
    category: "cliche",
    label: "Replaced cliché phrasing",
    pattern: /\bnavigating the complexit(?:y|ies) of\b/gi,
    minStrength: "light",
    variants: {
      editorial: ["handling", "working through"],
      conversational: ["dealing with", "sorting through"],
      technical: ["managing", "handling"],
      concise: ["handling"],
    },
  },
  {
    category: "cliche",
    label: "Replaced cliché phrasing",
    pattern: /\bnavigate the complexit(?:y|ies) of\b/gi,
    minStrength: "light",
    variants: {
      editorial: ["handle", "work through"],
      conversational: ["deal with", "sort through"],
      technical: ["manage", "handle"],
      concise: ["handle"],
    },
  },
  {
    category: "cliche",
    label: "Replaced cliché phrasing",
    pattern: /\bunlocks the (?:full )?potential of\b/gi,
    minStrength: "light",
    variants: {
      editorial: ["gets more out of", "makes full use of"],
      conversational: ["gets the most from"],
      technical: ["gets full value from", "maximizes"],
      concise: ["gets more from"],
    },
  },
  {
    category: "cliche",
    label: "Replaced cliché phrasing",
    pattern: /\bunlocking the (?:full )?potential of\b/gi,
    minStrength: "light",
    variants: {
      editorial: ["getting more out of", "making full use of"],
      conversational: ["getting the most from"],
      technical: ["getting full value from", "maximizing"],
      concise: ["getting more from"],
    },
  },
  {
    category: "cliche",
    label: "Replaced cliché phrasing",
    pattern: /\bunlock the (?:full )?potential of\b/gi,
    minStrength: "light",
    variants: {
      editorial: ["get more out of", "make full use of"],
      conversational: ["get the most from"],
      technical: ["get full value from", "maximize"],
      concise: ["get more from"],
    },
  },
  {
    category: "cliche",
    label: "Replaced cliché phrasing",
    pattern: /\bcutting[- ]edge\b/gi,
    minStrength: "light",
    variants: {
      editorial: ["modern", "recent"],
      conversational: ["newer", "modern"],
      technical: ["modern", "current"],
      concise: ["modern"],
    },
  },
  {
    category: "cliche",
    label: "Replaced cliché phrasing",
    pattern: /\bgroundbreaking\b/gi,
    minStrength: "balanced",
    variants: {
      editorial: ["original", "ambitious"],
      conversational: ["new", "standout"],
      technical: ["novel", "new"],
      concise: ["new"],
    },
  },
  {
    category: "cliche",
    label: "Replaced cliché phrasing",
    pattern: /\bembarks on (?:a|this) journey\b/gi,
    minStrength: "light",
    variants: {
      editorial: ["starts", "sets out"],
      conversational: ["gets started", "starts"],
      technical: ["begins"],
      concise: ["starts"],
    },
  },
  {
    category: "cliche",
    label: "Replaced cliché phrasing",
    pattern: /\bembark on (?:a|this) journey\b/gi,
    minStrength: "light",
    variants: {
      editorial: ["start", "set out"],
      conversational: ["get started", "start"],
      technical: ["begin"],
      concise: ["start"],
    },
  },
  {
    category: "cliche",
    label: "Replaced cliché phrasing",
    pattern: /\bbeacon of\b/gi,
    minStrength: "light",
    variants: {
      editorial: ["model of", "example of"],
      conversational: ["standout example of"],
      technical: ["example of"],
      concise: ["model of"],
    },
  },
  {
    category: "cliche",
    label: "Replaced cliché phrasing",
    pattern: /\bsymphony of\b/gi,
    minStrength: "light",
    variants: {
      editorial: ["blend of"],
      conversational: ["mix of"],
      technical: ["combination of"],
      concise: ["mix of"],
    },
  },
  {
    category: "cliche",
    label: "Replaced cliché phrasing",
    pattern: /\bunderscores\b/gi,
    minStrength: "light",
    variants: {
      editorial: ["shows", "highlights"],
      conversational: ["shows", "points to"],
      technical: ["highlights", "confirms"],
      concise: ["shows"],
    },
  },
  {
    category: "cliche",
    label: "Replaced cliché phrasing",
    pattern: /\bunderscore\b/gi,
    minStrength: "light",
    variants: {
      editorial: ["show", "highlight"],
      conversational: ["show", "point to"],
      technical: ["highlight", "confirm"],
      concise: ["show"],
    },
  },
  {
    category: "cliche",
    label: "Replaced cliché phrasing",
    pattern: /\bunderscored\b/gi,
    minStrength: "light",
    variants: {
      editorial: ["showed", "highlighted"],
      conversational: ["showed"],
      technical: ["highlighted", "confirmed"],
      concise: ["showed"],
    },
  },
  {
    category: "cliche",
    label: "Replaced cliché phrasing",
    pattern: /\bunderscoring\b/gi,
    minStrength: "light",
    variants: {
      editorial: ["showing", "highlighting"],
      conversational: ["showing"],
      technical: ["confirming", "highlighting"],
      concise: ["showing"],
    },
  },
  {
    category: "cliche",
    label: "Replaced cliché phrasing",
    pattern: /\brealm of\b/gi,
    minStrength: "light",
    variants: {
      editorial: ["world of", "field of"],
      conversational: ["world of"],
      technical: ["area of", "field of"],
      concise: ["field of"],
    },
  },
  {
    category: "cliche",
    label: "Replaced cliché phrasing",
    pattern: /\bparadigm shift\b/gi,
    minStrength: "light",
    variants: {
      editorial: ["fundamental change", "major shift"],
      conversational: ["big change"],
      technical: ["architectural shift", "major change"],
      concise: ["major shift"],
    },
  },
  {
    category: "cliche",
    label: "Replaced cliché phrasing",
    pattern: /\bsynergy\b/gi,
    minStrength: "light",
    variants: {
      editorial: ["alignment", "coordination"],
      conversational: ["teamwork"],
      technical: ["tight integration"],
      concise: ["alignment"],
    },
  },

  // Transitions
  {
    category: "transition",
    label: "Softened stiff transitions",
    pattern: /\bfurthermore,?\s*/gi,
    minStrength: "light",
    variants: {
      editorial: ["Also, ", "Beyond that, "],
      conversational: ["Plus, ", "On top of that, "],
      technical: ["Also, ", "In addition, "],
      concise: ["Also, ", ""],
    },
  },
  {
    category: "transition",
    label: "Softened stiff transitions",
    pattern: /\bmoreover,?\s*/gi,
    minStrength: "light",
    variants: {
      editorial: ["Also, ", "Just as important, "],
      conversational: ["And ", "Plus, "],
      technical: ["Also, ", "Next, "],
      concise: ["", "Also, "],
    },
  },
  {
    category: "transition",
    label: "Softened stiff transitions",
    pattern: /\badditionally,?\s*/gi,
    minStrength: "balanced",
    variants: {
      editorial: ["Also, ", ""],
      conversational: ["Also, ", "Plus, "],
      technical: ["Also, ", ""],
      concise: [""],
    },
  },
  {
    category: "transition",
    label: "Softened stiff transitions",
    pattern: /\bconsequently,?\s*/gi,
    minStrength: "balanced",
    variants: {
      editorial: ["So ", "As a result, "],
      conversational: ["So ", "Because of that, "],
      technical: ["As a result, ", "So "],
      concise: ["So "],
    },
  },
  {
    category: "transition",
    label: "Softened stiff transitions",
    pattern: /\bnevertheless,?\s*/gi,
    minStrength: "balanced",
    variants: {
      editorial: ["Still, ", "Yet "],
      conversational: ["Even so, ", "Still, "],
      technical: ["Still, ", "However, "],
      concise: ["Still, "],
    },
  },
  {
    category: "transition",
    label: "Softened stiff transitions",
    pattern: /\bsubsequently,?\s*/gi,
    minStrength: "balanced",
    variants: {
      editorial: ["Then ", "After that, "],
      conversational: ["Then ", "Next, "],
      technical: ["Then ", "Afterward, "],
      concise: ["Then "],
    },
  },

  // Conclusions
  {
    category: "conclusion",
    label: "Removed template sign-offs",
    pattern: /\bin conclusion,?\s*/gi,
    minStrength: "light",
    variants: {
      editorial: ["", "Put simply, "],
      conversational: ["", "Bottom line: "],
      technical: ["", "In short, "],
      concise: [""],
    },
  },
  {
    category: "conclusion",
    label: "Removed template sign-offs",
    pattern: /\bto (?:summarize|sum up),?\s*/gi,
    minStrength: "light",
    variants: {
      editorial: ["In short, ", ""],
      conversational: ["Bottom line: ", ""],
      technical: ["In short, ", ""],
      concise: [""],
    },
  },
  {
    category: "conclusion",
    label: "Removed template sign-offs",
    pattern: /\boverall,\s*/gi,
    minStrength: "deep",
    variants: {
      editorial: [""],
      conversational: [""],
      technical: [""],
      concise: [""],
    },
  },
  {
    category: "conclusion",
    label: "Removed template sign-offs",
    pattern: /\bultimately,\s*/gi,
    minStrength: "balanced",
    variants: {
      editorial: [""],
      conversational: [""],
      technical: [""],
      concise: [""],
    },
  },

  // Additional high-frequency LLM clichés & structural templates
  {
    category: "opener",
    label: "Trimmed stock openers",
    pattern: /\bin this day and age,?\s*/gi,
    minStrength: "light",
    variants: {
      editorial: ["Today, ", ""],
      conversational: ["These days, ", ""],
      technical: ["Today, ", ""],
      concise: [""],
    },
  },
  {
    category: "filler",
    label: "Cut wordy lead-ins",
    pattern: /\bit goes without saying(?: that)?,?\s*/gi,
    minStrength: "light",
    variants: {
      editorial: [""],
      conversational: [""],
      technical: [""],
      concise: [""],
    },
  },
  {
    category: "filler",
    label: "Cut wordy lead-ins",
    pattern: /\brest assured,?\s*/gi,
    minStrength: "light",
    variants: {
      editorial: [""],
      conversational: [""],
      technical: [""],
      concise: [""],
    },
  },
  {
    category: "filler",
    label: "Cut wordy lead-ins",
    pattern: /\bin essence,?\s*/gi,
    minStrength: "balanced",
    variants: {
      editorial: [""],
      conversational: [""],
      technical: [""],
      concise: [""],
    },
  },
  {
    category: "filler",
    label: "Cut wordy lead-ins",
    pattern: /\bsimply put,?\s*/gi,
    minStrength: "balanced",
    variants: {
      editorial: [""],
      conversational: [""],
      technical: [""],
      concise: [""],
    },
  },
  {
    category: "transition",
    label: "Softened stiff transitions",
    pattern: /\bthat being said,?\s*/gi,
    minStrength: "light",
    variants: {
      editorial: ["Still, ", "Even so, "],
      conversational: ["Still, ", "Though "],
      technical: ["Still, ", "Even so, "],
      concise: ["Still, "],
    },
  },
  {
    category: "transition",
    label: "Softened stiff transitions",
    pattern: /\bwith that in mind,?\s*/gi,
    minStrength: "balanced",
    variants: {
      editorial: ["So ", ""],
      conversational: ["So ", ""],
      technical: ["So ", ""],
      concise: ["So ", ""],
    },
  },
  {
    category: "transition",
    label: "Softened stiff transitions",
    pattern: /\bnotably,\s*/gi,
    minStrength: "balanced",
    variants: {
      editorial: [""],
      conversational: [""],
      technical: [""],
      concise: [""],
    },
  },
  {
    category: "transition",
    label: "Softened stiff transitions",
    pattern: /\bimportantly,\s*/gi,
    minStrength: "balanced",
    variants: {
      editorial: [""],
      conversational: [""],
      technical: [""],
      concise: [""],
    },
  },
  {
    category: "transition",
    label: "Softened stiff transitions",
    pattern: /\bas previously mentioned,?\s*/gi,
    minStrength: "balanced",
    variants: {
      editorial: ["Earlier, ", ""],
      conversational: ["Like I said, ", ""],
      technical: ["As noted above, ", ""],
      concise: [""],
    },
  },
  {
    category: "hedge",
    label: "Strengthened hedges",
    pattern: /\bundoubtedly,?\s*/gi,
    minStrength: "balanced",
    variants: {
      editorial: [""],
      conversational: [""],
      technical: [""],
      concise: [""],
    },
  },
  {
    category: "filler",
    label: "Tightened phrasing",
    pattern: /\b(?:moving|going) forward,?\s*/gi,
    minStrength: "balanced",
    variants: {
      editorial: ["Next, ", "From here, "],
      conversational: ["Next up, ", "From now on, "],
      technical: ["Next, ", ""],
      concise: ["Next, "],
    },
  },
  {
    category: "cliche",
    label: "Replaced cliché phrasing",
    pattern: /\bdive deep into\b/gi,
    minStrength: "light",
    variants: {
      editorial: ["look closely at", "unpack"],
      conversational: ["dig into", "get into"],
      technical: ["inspect", "examine"],
      concise: ["cover"],
    },
  },
  {
    category: "cliche",
    label: "Replaced cliché phrasing",
    pattern: /\bdeep dive into\b/gi,
    minStrength: "light",
    variants: {
      editorial: ["close look at", "walkthrough of"],
      conversational: ["good look at", "breakdown of"],
      technical: ["detailed look at", "breakdown of"],
      concise: ["look at"],
    },
  },
  {
    category: "cliche",
    label: "Replaced cliché phrasing",
    pattern: /\bstreamlines\b/gi,
    minStrength: "light",
    variants: {
      editorial: ["simplifies", "speeds up"],
      conversational: ["simplifies", "smooths out"],
      technical: ["simplifies", "cuts steps from"],
      concise: ["simplifies"],
    },
  },
  {
    category: "cliche",
    label: "Replaced cliché phrasing",
    pattern: /\bstreamlined\b/gi,
    minStrength: "light",
    variants: {
      editorial: ["simplified", "tightened"],
      conversational: ["cleaned up", "simplified"],
      technical: ["simplified", "trimmed"],
      concise: ["trimmed"],
    },
  },
  {
    category: "cliche",
    label: "Replaced cliché phrasing",
    pattern: /\bstreamlining\b/gi,
    minStrength: "light",
    variants: {
      editorial: ["simplifying", "speeding up"],
      conversational: ["cleaning up", "simplifying"],
      technical: ["simplifying", "reducing"],
      concise: ["simplifying"],
    },
  },
  {
    category: "cliche",
    label: "Replaced cliché phrasing",
    pattern: /\bstreamline\b/gi,
    minStrength: "light",
    variants: {
      editorial: ["simplify", "speed up"],
      conversational: ["simplify", "clean up"],
      technical: ["simplify", "cut friction in"],
      concise: ["simplify"],
    },
  },
  {
    category: "cliche",
    label: "Replaced cliché phrasing",
    pattern: /\belevates\b/gi,
    minStrength: "light",
    variants: {
      editorial: ["improves", "sharpens"],
      conversational: ["improves", "lifts"],
      technical: ["improves", "raises"],
      concise: ["improves"],
    },
  },
  {
    category: "cliche",
    label: "Replaced cliché phrasing",
    pattern: /\belevate\b/gi,
    minStrength: "light",
    variants: {
      editorial: ["improve", "sharpen"],
      conversational: ["improve", "boost"],
      technical: ["improve", "raise"],
      concise: ["improve"],
    },
  },
  {
    category: "cliche",
    label: "Replaced cliché phrasing",
    pattern: /\bempowers\b/gi,
    minStrength: "light",
    variants: {
      editorial: ["lets", "helps"],
      conversational: ["lets", "helps"],
      technical: ["lets", "enables"],
      concise: ["lets"],
    },
  },
  {
    category: "cliche",
    label: "Replaced cliché phrasing",
    pattern: /\bempower\b/gi,
    minStrength: "light",
    variants: {
      editorial: ["let", "help"],
      conversational: ["let", "help"],
      technical: ["let", "enable"],
      concise: ["let"],
    },
  },
  {
    category: "cliche",
    label: "Replaced cliché phrasing",
    pattern: /\bharness(?:es|ed|ing)? the power of\b/gi,
    minStrength: "light",
    variants: {
      editorial: ["use"],
      conversational: ["use"],
      technical: ["use"],
      concise: ["use"],
    },
  },
  {
    category: "cliche",
    label: "Replaced cliché phrasing",
    pattern: /\brevolutioniz(?:e|es)\b/gi,
    minStrength: "balanced",
    variants: {
      editorial: ["reshape", "change"],
      conversational: ["shake up", "change"],
      technical: ["change", "rework"],
      concise: ["reshape"],
    },
  },
  {
    category: "cliche",
    label: "Replaced cliché phrasing",
    pattern: /\bpaves the way for\b/gi,
    minStrength: "light",
    variants: {
      editorial: ["makes room for", "sets up"],
      conversational: ["opens the door for"],
      technical: ["enables", "sets up"],
      concise: ["enables"],
    },
  },
  {
    category: "cliche",
    label: "Replaced cliché phrasing",
    pattern: /\bpave the way for\b/gi,
    minStrength: "light",
    variants: {
      editorial: ["make room for", "set up"],
      conversational: ["open the door for"],
      technical: ["enable", "set up"],
      concise: ["enable"],
    },
  },
  {
    category: "filler",
    label: "Tightened phrasing",
    pattern: /\b(?:serves|stands) as an\b/gi,
    minStrength: "light",
    variants: {
      editorial: ["is an"],
      conversational: ["is an"],
      technical: ["is an"],
      concise: ["is an"],
    },
  },
  {
    category: "filler",
    label: "Tightened phrasing",
    pattern: /\b(?:serves|stands) as a\b/gi,
    minStrength: "light",
    variants: {
      editorial: ["is a"],
      conversational: ["is a"],
      technical: ["is a"],
      concise: ["is a"],
    },
  },
  {
    category: "cliche",
    label: "Replaced cliché phrasing",
    pattern: /\bsheds light on\b/gi,
    minStrength: "light",
    variants: {
      editorial: ["explains", "shows"],
      conversational: ["shows", "clears up"],
      technical: ["explains", "shows"],
      concise: ["shows"],
    },
  },
  {
    category: "cliche",
    label: "Replaced cliché phrasing",
    pattern: /\bshed light on\b/gi,
    minStrength: "light",
    variants: {
      editorial: ["explain", "show"],
      conversational: ["show", "clear up"],
      technical: ["explain", "show"],
      concise: ["show"],
    },
  },
  {
    category: "cliche",
    label: "Replaced cliché phrasing",
    pattern: /\bat the heart of\b/gi,
    minStrength: "balanced",
    variants: {
      editorial: ["central to", "behind"],
      conversational: ["at the center of", "behind"],
      technical: ["core to", "behind"],
      concise: ["behind"],
    },
  },
  {
    category: "cliche",
    label: "Replaced cliché phrasing",
    pattern: /\b(?:a )?(?:myriad|plethora) of\b/gi,
    minStrength: "light",
    variants: {
      editorial: ["many", "plenty of"],
      conversational: ["plenty of", "lots of"],
      technical: ["many", "several"],
      concise: ["many"],
    },
  },
  {
    category: "cliche",
    label: "Replaced cliché phrasing",
    pattern: /\bholistic\b/gi,
    minStrength: "balanced",
    variants: {
      editorial: ["full", "complete"],
      conversational: ["well-rounded", "full"],
      technical: ["end-to-end", "complete"],
      concise: ["full"],
    },
  },
  {
    category: "cliche",
    label: "Replaced cliché phrasing",
    pattern: /\bboasts\b/gi,
    minStrength: "light",
    variants: {
      editorial: ["has", "includes"],
      conversational: ["has", "comes with"],
      technical: ["has", "supports"],
      concise: ["has"],
    },
  },
  {
    category: "cliche",
    label: "Replaced cliché phrasing",
    pattern: /\bembodies\b/gi,
    minStrength: "light",
    variants: {
      editorial: ["shows", "reflects"],
      conversational: ["shows"],
      technical: ["reflects", "models"],
      concise: ["shows"],
    },
  },
  {
    category: "cliche",
    label: "Replaced cliché phrasing",
    pattern: /\bencapsulates\b/gi,
    minStrength: "light",
    variants: {
      editorial: ["captures", "sums up"],
      conversational: ["sums up", "captures"],
      technical: ["captures", "summarizes"],
      concise: ["captures"],
    },
  },
  {
    category: "cliche",
    label: "Replaced cliché phrasing",
    pattern: /\brapidly evolving\b/gi,
    minStrength: "light",
    variants: {
      editorial: ["fast-changing", "shifting"],
      conversational: ["fast-moving", "changing"],
      technical: ["fast-moving", "changing"],
      concise: ["shifting"],
    },
  },
  {
    category: "cliche",
    label: "Replaced cliché phrasing",
    pattern: /\bdynamic landscape\b/gi,
    minStrength: "light",
    variants: {
      editorial: ["shifting field", "changing market"],
      conversational: ["moving target", "changing space"],
      technical: ["changing ecosystem", "moving stack"],
      concise: ["changing field"],
    },
  },
  {
    category: "cliche",
    label: "Replaced cliché phrasing",
    pattern: /\bever[- ]changing\b/gi,
    minStrength: "light",
    variants: {
      editorial: ["shifting", "changing"],
      conversational: ["always shifting", "changing"],
      technical: ["changing", "evolving"],
      concise: ["changing"],
    },
  },
];

export interface PhrasePassOutput {
  text: string;
  counts: Map<string, number>;
}

export function applyPhraseRules(
  input: string,
  tone: TonePreset,
  strength: RewriteStrength,
): PhrasePassOutput {
  let text = input;
  const counts = new Map<string, number>();
  const targetRank = STRENGTH_RANK[strength];
  let pickCursor = 0;

  for (const rule of RULES) {
    if (STRENGTH_RANK[rule.minStrength] > targetRank) continue;
    const options = rule.variants[tone];
    if (!options || options.length === 0) continue;

    text = text.replace(rule.pattern, (match, offset, full) => {
      const choice = options[pickCursor % options.length];
      pickCursor++;

      counts.set(rule.label, (counts.get(rule.label) ?? 0) + 1);

      if (choice === "") {
        // Capitalize the next letter when removing a sentence-leading phrase.
        const before = full.slice(Math.max(0, offset - 2), offset);
        const atSentenceStart = offset === 0 || /[.!?\n]\s*$/.test(before);
        return atSentenceStart ? "__CAP_NEXT__" : "";
      }

      return preserveCase(match, choice);
    });
  }

  // Apply deferred sentence-start capitalization cleanly.
  text = text.replace(/__CAP_NEXT__(\s*)([a-z])/g, (_, ws: string, ch: string) => {
    return `${ws}${ch.toUpperCase()}`;
  });
  text = text.replace(/__CAP_NEXT__/g, "");

  return { text, counts };
}
