import type { AnalysisResult, HumanQuirksLevel, RewriteOptions } from "@/types/editor";

export const DEFAULT_OPENROUTER_MODEL = "google/gemini-2.5-flash";

export function isOpenRouterConfigured(): boolean {
  const key = process.env.OPENROUTER_API_KEY?.trim();
  return Boolean(key && key.length > 0);
}

export function getOpenRouterModel(): string {
  return process.env.OPENROUTER_MODEL?.trim() || DEFAULT_OPENROUTER_MODEL;
}

export interface OpenRouterRewriteParams {
  paragraph: string;
  options: RewriteOptions;
  passNumber: number;
  temperature: number;
  previousAnalysis?: AnalysisResult;
  signal?: AbortSignal;
}

function buildSystemPrompt(options: RewriteOptions): string {
  const toneGuide: Record<RewriteOptions["tone"], string> = {
    editorial:
      "Write like a thoughtful human magazine/blog editor: grounded, direct, varied rhythm, subtle personality, zero corporate sheen.",
    conversational:
      "Write like a sharp human blogger talking to a peer over coffee: warm, candid, natural contractions, occasional short punchy lines.",
    technical:
      "Write like a senior engineer writing an engineering blog post: crisp, concrete, no hype words, direct verbs, accurate terminology.",
    concise:
      "Write tightly like a seasoned columnist cutting fluff: every sentence earns its spot, mix clipped beats with crisp medium lines.",
  };

  const quirksGuide: Record<HumanQuirksLevel, string> = {
    off: "Keep grammar crisp and polished without deliberate casual quirks.",
    natural:
      "Use natural human rhythm: occasional conjunction openers ('And', 'But', 'So'), contractions, and varied sentence lengths (mix short 4-8 word lines with longer 18-28 word thoughts).",
    bold:
      "Push human asymmetry boldly: mix sharp 3-7 word punch lines with longer winding thoughts, occasional 'And'/'But'/'So' openers, light parenthetical asides or em-dash pivots (sparingly), and skip neat mini-summary wrap-up sentences. Do NOT introduce spelling errors or broken grammar.",
  };

  const voiceSection = options.voiceSample?.trim()
    ? `\n\nMATCH THE AUTHOR'S VOICE SAMPLE (imitate cadence, sentence length mix, and plainness — do NOT copy its topic or facts):\n"""\n${options.voiceSample.trim().slice(0, 1800)}\n"""`
    : "";

  return `You are an expert human copyeditor performing a structural rewrite of a blog paragraph.
Your goal is to preserve 100% of the factual meaning, arguments, technical terms, and protected tokens while completely rewiring repetitive AI phrasing and uniform syntax so it reads like a real person wrote it.

TONE: ${toneGuide[options.tone]}
HUMAN RHYTHM: ${quirksGuide[options.quirks]}

STRICT RULES:
1. Preserve EVERY sentinel token matching __CDX_LOCK_0__, __CDX_LOCK_1__, etc. verbatim and unchanged.
2. Preserve all factual claims, names, numbers, versions, and logical relationships. Do NOT invent new statistics, quotes, or claims.
3. Rebuild sentence structures — reorder clauses, split uniform medium sentences, merge choppy pairs, replace abstract Latinate nouns with plain active verbs.
4. BAN these AI clichés and templates completely: delve, tapestry, testament, crucial role, pivotal, leverage, utilize, seamless, robust, comprehensive, cutting-edge, groundbreaking, game-changer, foster, synergy, paradigm shift, streamline, elevate, empower, revolutionize, myriad, plethora, holistic, furthermore, moreover, additionally, consequently, nevertheless, subsequently, in conclusion, to summarize, in today's fast-paced world, ever-evolving landscape, it is worth noting, it is important to note, unlock the potential, navigate the complexities, "not just X, it's Y", "not only X, but also Y".
5. Do NOT use zero-width characters, Cyrillic homoglyphs, intentional typos, or awkward broken English.
6. Output ONLY the rewritten paragraph text — no quotes around it, no explanations, no preamble, no markdown headings you weren't given.${voiceSection}`;
}

function buildUserPrompt(params: OpenRouterRewriteParams): string {
  const { paragraph, options, passNumber, previousAnalysis } = params;

  const strengthNote =
    options.strength === "deep"
      ? "Rewire sentence structure aggressively while keeping every single fact intact."
      : options.strength === "light"
        ? "Make light, surgical improvements without over-rewriting."
        : "Make a balanced structural rewrite — noticeably fresher syntax, exact same meaning.";

  const contractionNote = options.useContractions
    ? "Use natural contractions (don't, it's, can't, won't, you're, we're) where they fit the tone."
    : "Avoid contractions; keep verb forms spelled out.";

  let feedback = "";
  if (passNumber > 1 && previousAnalysis) {
    const issues: string[] = [];
    if (previousAnalysis.flaggedPhrases.length > 0) {
      issues.push(
        `Still contains stiff/AI phrases: ${previousAnalysis.flaggedPhrases
          .slice(0, 6)
          .map((f) => `"${f.phrase}"`)
          .join(", ")}`,
      );
    }
    if (previousAnalysis.metrics.burstinessRatio < 0.45) {
      issues.push(
        `Sentence lengths are too uniform (burstiness ${previousAnalysis.metrics.burstinessRatio}, avg ${previousAnalysis.metrics.avgSentenceLength}w). Mix at least one short punchy sentence (4-8 words) with a longer flowing sentence.`,
      );
    }
    if (previousAnalysis.metrics.passiveRatio > 0.2) {
      issues.push("Convert passive constructions into direct active voice.");
    }
    if (previousAnalysis.metrics.repeatedOpenerCount > 0) {
      issues.push("Vary repeated sentence openers.");
    }

    if (issues.length > 0) {
      feedback = `\n\nITERATION ${passNumber} FEEDBACK TO FIX:\n- ${issues.join("\n- ")}`;
    } else {
      feedback = `\n\nITERATION ${passNumber}: Push sentence rhythm asymmetry and plain, direct human wording slightly further without drifting in meaning.`;
    }
  }

  return `Rewrite this paragraph (Pass ${passNumber}). ${strengthNote} ${contractionNote}${feedback}

PARAGRAPH:
${paragraph}`;
}

export async function callOpenRouterRewrite(
  params: OpenRouterRewriteParams,
): Promise<string> {
  const apiKey = process.env.OPENROUTER_API_KEY?.trim();
  if (!apiKey) {
    throw new Error("OPENROUTER_API_KEY is not configured.");
  }

  const model = getOpenRouterModel();
  const timeoutController = new AbortController();
  const timeoutId = setTimeout(() => timeoutController.abort(), 14_000);

  const combinedSignal = params.signal
    ? AbortSignal.any([params.signal, timeoutController.signal])
    : timeoutController.signal;

  try {
    const headers: Record<string, string> = {
      Authorization: `Bearer ${apiKey}`,
      "Content-Type": "application/json",
      "X-Title": process.env.OPENROUTER_APP_NAME?.trim() || "Cadence Writing Studio",
    };

    const siteUrl = process.env.OPENROUTER_SITE_URL?.trim();
    if (siteUrl) {
      headers["HTTP-Referer"] = siteUrl;
    }

    const response = await fetch("https://openrouter.ai/api/v1/chat/completions", {
      method: "POST",
      headers,
      signal: combinedSignal,
      body: JSON.stringify({
        model,
        temperature: params.temperature,
        top_p: 0.92,
        frequency_penalty: 0.25,
        presence_penalty: 0.2,
        messages: [
          { role: "system", content: buildSystemPrompt(params.options) },
          { role: "user", content: buildUserPrompt(params) },
        ],
      }),
    });

    if (!response.ok) {
      const errorText = await response.text().catch(() => "");
      throw new Error(
        `OpenRouter returned ${response.status}: ${errorText.slice(0, 180) || response.statusText}`,
      );
    }

    const data = (await response.json()) as {
      choices?: Array<{ message?: { content?: string } }>;
    };
    const content = data.choices?.[0]?.message?.content?.trim();
    if (!content) {
      throw new Error("OpenRouter returned an empty response.");
    }

    // Strip stray wrapping quotes if a model adds them
    const cleaned =
      content.startsWith('"') && content.endsWith('"') && !params.paragraph.startsWith('"')
        ? content.slice(1, -1).trim()
        : content;

    return cleaned;
  } finally {
    clearTimeout(timeoutId);
  }
}
