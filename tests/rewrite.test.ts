import { describe, expect, it } from "vitest";
import { computeWordDiff, maskProtectedSpans, rewriteText } from "@/lib/rewrite";
import { SAMPLE_DRAFTS } from "@/lib/samples/drafts";

describe("maskProtectedSpans", () => {
  it("keeps inline code, URLs, and direct quotes untouched", () => {
    const source =
      'Use `zod.safeParse()` and see https://zod.dev for details, because "leverage" is quoted.';
    const masked = maskProtectedSpans(source);
    expect(masked.count).toBe(3);
    expect(masked.text).not.toContain("zod.safeParse()");
    expect(masked.text).not.toContain("https://zod.dev");
    expect(masked.restore(masked.text)).toBe(source);
  });
});

describe("rewriteText", () => {
  it("improves naturalness score and reduces flagged phrases on sample drafts", async () => {
    for (const sample of SAMPLE_DRAFTS) {
      const result = await rewriteText(sample.text, {
        tone: "editorial",
        strength: "balanced",
        useContractions: true,
        varyRhythm: true,
        preserveCodeAndUrls: true,
      });

      expect(result.after.naturalnessScore).toBeGreaterThan(
        result.before.naturalnessScore,
      );
      expect(result.after.flaggedPhrases.length).toBeLessThan(
        result.before.flaggedPhrases.length,
      );
      expect(result.changes.length).toBeGreaterThan(0);
      expect(result.diff.length).toBeGreaterThan(0);
    }
  });

  it("preserves inline code and URLs when preserveCodeAndUrls is enabled", async () => {
    const tutorial = SAMPLE_DRAFTS.find((s) => s.id === "dev-tutorial");
    expect(tutorial).toBeDefined();

    const result = await rewriteText(tutorial!.text, {
      tone: "technical",
      strength: "deep",
      useContractions: true,
      varyRhythm: true,
      preserveCodeAndUrls: true,
    });

    expect(result.revisedText).toContain("`useReducer`");
    expect(result.revisedText).toContain("`zod.safeParse()`");
    expect(result.revisedText).toContain("https://react.dev/learn/managing-state");
  });

  it("respects useContractions=false", async () => {
    const input = "We do not ship broken builds because it is not worth the risk.";
    const result = await rewriteText(input, {
      useContractions: false,
      varyRhythm: false,
      strength: "light",
    });

    expect(result.revisedText).toContain("do not");
    expect(result.revisedText).toContain("is not");
  });
});

describe("computeWordDiff", () => {
  it("round-trips both original and revised strings accurately", () => {
    const before = "Furthermore, teams should utilize simple tools in order to ship faster.";
    const after = "Also, teams should use simple tools to ship faster.";
    const diff = computeWordDiff(before, after);

    const reconstructedBefore = diff
      .filter((t) => t.type !== "added")
      .map((t) => t.value)
      .join("");
    const reconstructedAfter = diff
      .filter((t) => t.type !== "removed")
      .map((t) => t.value)
      .join("");

    expect(reconstructedBefore).toBe(before);
    expect(reconstructedAfter).toBe(after);
  });
});
