import { describe, expect, it, vi, afterEach } from "vitest";
import { analyzeText, computeMeaningRetention } from "@/lib/analysis";
import { rewriteText } from "@/lib/rewrite";
import { SAMPLE_DRAFTS } from "@/lib/samples/drafts";

afterEach(() => {
  vi.unstubAllGlobals();
  delete process.env.OPENROUTER_API_KEY;
});

describe("AI structural template detection", () => {
  it("flags structural templates like 'not just X, it's Y' and inflated verbs", () => {
    const sample =
      "It's not just caching, it's resilience. Teams must streamline workflows and harness the power of automation to elevate reliability.";
    const analysis = analyzeText(sample);
    const categories = analysis.flaggedPhrases.map((f) => f.category);
    expect(categories).toContain("structure");
    expect(analysis.flaggedPhrases.length).toBeGreaterThanOrEqual(4);
  });
});

describe("computeMeaningRetention", () => {
  it("passes when facts and core keywords stay intact", () => {
    const orig =
      "In 2026, Redis caching cut p95 latency by 42% and saved $1,200 per month on database load.";
    const rev =
      "Redis caching dropped p95 latency by 42% in 2026, saving $1,200 a month on database load.";
    const report = computeMeaningRetention(orig, rev);
    expect(report.passed).toBe(true);
    expect(report.lockedPreserved).toBe(report.lockedTotal);
    expect(report.retentionScore).toBeGreaterThanOrEqual(80);
  });

  it("blocks candidates that drop factual numbers or drift off-topic", () => {
    const orig =
      "Redis caching cut p95 latency by 42% and saved $1,200 per month on database load.";
    const drifted =
      "Modern teams love building fast apps with clean developer tools and great docs.";
    const report = computeMeaningRetention(orig, drifted);
    expect(report.passed).toBe(false);
    expect(report.lockedPreserved).toBeLessThan(report.lockedTotal);
  });
});

describe("Iterative multi-pass engine", () => {
  it("produces pass timeline and paragraph traces with high meaning retention", async () => {
    const blog = SAMPLE_DRAFTS[0].text;
    const result = await rewriteText(blog, {
      tone: "conversational",
      strength: "deep",
      maxPasses: 3,
      quirks: "bold",
      engine: "local",
    });

    expect(result.iterations.length).toBeGreaterThanOrEqual(2);
    expect(result.paragraphTraces.length).toBe(2);
    expect(result.after.naturalnessScore).toBeGreaterThan(result.before.naturalnessScore);
    expect(result.meaning.passed).toBe(true);
    expect(result.meaning.retentionScore).toBeGreaterThanOrEqual(70);
    expect(result.providerId).toBe("local-iterative-v2");
  });

  it("falls back cleanly to local engine when OpenRouter is requested without a key", async () => {
    const result = await rewriteText(
      "In today's fast-paced world, teams must leverage simple caching strategies.",
      { engine: "openrouter", maxPasses: 2 },
    );

    expect(result.usedFallback).toBe(true);
    expect(result.fallbackReason).toContain("OPENROUTER_API_KEY");
    expect(result.providerId).toBe("local-iterative-v2");
    expect(result.revisedText.length).toBeGreaterThan(10);
  });

  it("uses OpenRouter when configured and preserves locked facts across retries", async () => {
    process.env.OPENROUTER_API_KEY = "test-key";

    const mockFetch = vi.fn().mockResolvedValue({
      ok: true,
      json: async () => ({
        choices: [
          {
            message: {
              content:
                "Redis cut latency by __CDX_LOCK_0__ during peak traffic. Simple caching rules beat clever abstractions, and teams don't need extra complexity to stay fast.",
            },
          },
        ],
      }),
    });
    vi.stubGlobal("fetch", mockFetch);

    const input =
      "In today's fast-paced world, Redis plays a crucial role in cutting latency by 42% during peak traffic. Furthermore, teams should leverage simple caching rules.";

    const result = await rewriteText(input, {
      engine: "openrouter",
      maxPasses: 2,
      tone: "editorial",
      quirks: "natural",
    });

    expect(mockFetch).toHaveBeenCalled();
    expect(result.providerId).toContain("openrouter:");
    expect(result.usedFallback).toBe(false);
    expect(result.revisedText).toContain("42%");
    expect(result.meaning.lockedPreserved).toBe(result.meaning.lockedTotal);
  });
});
