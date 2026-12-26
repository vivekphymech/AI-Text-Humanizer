import type { AppliedChange, RewriteOptions } from "@/types/editor";
import { applyContractions } from "./contractions";
import { applyPhraseRules } from "./phrase-rules";
import { maskProtectedSpans } from "./protected-spans";
import { varySentenceRhythm } from "./rhythm";

export interface ProviderOutput {
  revisedText: string;
  changes: AppliedChange[];
  providerId: string;
}

/**
 * Provider boundary so a future LLM-backed adapter can plug in cleanly without
 * changing route handlers, scoring, or UI code.
 */
export interface RewriteProvider {
  readonly id: string;
  rewrite(input: string, options: RewriteOptions): Promise<ProviderOutput> | ProviderOutput;
}

function normalizeSpacingAndPunctuation(text: string): string {
  return text
    .replace(/[ \t]{2,}/g, " ")
    .replace(/ +([,.;:!?])/g, "$1")
    .replace(/([.!?])\s+([a-z])/g, (_, p: string, c: string) => `${p} ${c.toUpperCase()}`)
    .replace(/\n{3,}/g, "\n\n")
    .replace(/^\s+|\s+$/g, "")
    .replace(/^[a-z]/, (c) => c.toUpperCase());
}

export const localHeuristicProvider: RewriteProvider = {
  id: "local-editorial-v1",

  rewrite(input: string, options: RewriteOptions): ProviderOutput {
    const protectedRun = options.preserveCodeAndUrls
      ? maskProtectedSpans(input)
      : { text: input, restore: (value: string) => value, count: 0 };

    let working = protectedRun.text;
    const changes: AppliedChange[] = [];

    // Pass 1: de-cliché, cut hollow intros/outros, soften stiff transitions
    const phrasePass = applyPhraseRules(working, options.tone, options.strength);
    working = phrasePass.text;
    for (const [label, count] of phrasePass.counts.entries()) {
      changes.push({ category: "phrasing", label, count });
    }

    // Pass 2: natural contractions
    if (options.useContractions) {
      const contractionPass = applyContractions(working, options.tone, options.strength);
      working = contractionPass.text;
      if (contractionPass.count > 0) {
        changes.push({
          category: "voice",
          label: "Added natural contractions",
          count: contractionPass.count,
        });
      }
    }

    // Pass 3: sentence rhythm / burstiness & opener de-duplication
    if (options.varyRhythm) {
      const rhythmPass = varySentenceRhythm(working, options.tone, options.strength);
      working = rhythmPass.text;
      if (rhythmPass.splitCount > 0) {
        changes.push({
          category: "rhythm",
          label: "Split dense compound sentences",
          count: rhythmPass.splitCount,
        });
      }
      if (rhythmPass.mergeCount > 0) {
        changes.push({
          category: "rhythm",
          label: "Merged uniform short pairs",
          count: rhythmPass.mergeCount,
        });
      }
      if (rhythmPass.openerCount > 0) {
        changes.push({
          category: "rhythm",
          label: "Varied repeated openers",
          count: rhythmPass.openerCount,
        });
      }
    }

    const cleaned = normalizeSpacingAndPunctuation(working);
    const restored = protectedRun.restore(cleaned);

    return {
      revisedText: restored,
      changes,
      providerId: this.id,
    };
  },
};
