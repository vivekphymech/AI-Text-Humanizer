import { describe, expect, it } from "vitest";
import { analyzeText, splitSentences } from "@/lib/analysis";

describe("splitSentences", () => {
  it("handles abbreviations and decimal numbers without false splits", () => {
    const sample =
      "Dr. Rao shipped v2.4 today, e.g. faster caching. It cut p95 latency in half!";
    const result = splitSentences(sample);
    expect(result).toHaveLength(2);
    expect(result[0].text).toContain("Dr. Rao");
    expect(result[1].text).toBe("It cut p95 latency in half!");
  });
});

describe("analyzeText", () => {
  it("returns zeroed metrics for empty input", () => {
    const result = analyzeText("   ");
    expect(result.naturalnessScore).toBe(0);
    expect(result.metrics.wordCount).toBe(0);
    expect(result.flaggedPhrases).toHaveLength(0);
  });

  it("flags cliché-heavy prose with a lower score than direct human prose", () => {
    const stiffDraft = `In today's fast-paced world, leveraging cutting-edge frameworks plays a crucial role in building robust software. Furthermore, it is worth noting that teams must delve into a rich tapestry of tools in order to achieve seamless collaboration. Moreover, this approach is a testament to groundbreaking innovation. In conclusion, thoughtful systems unlock the full potential of modern engineering.`;

    const directDraft = `Most teams pick a framework too early. Start with the simplest tool that ships the feature, measure where it actually hurts, and swap pieces later. Short releases beat clever architecture. That habit doesn't sound flashy, yet it saves months once real traffic arrives.`;

    const stiff = analyzeText(stiffDraft);
    const direct = analyzeText(directDraft);

    expect(stiff.flaggedPhrases.length).toBeGreaterThanOrEqual(8);
    expect(direct.flaggedPhrases.length).toBe(0);
    expect(direct.naturalnessScore).toBeGreaterThan(stiff.naturalnessScore + 25);
    expect(stiff.riskBand).toBe("high");
    expect(direct.riskBand).toBe("low");
  });

  it("detects repeated sentence openers across adjacent sentences", () => {
    const text =
      "Additionally, caching reduces load. Additionally, queues absorb bursts. Additionally, retries mask blips.";
    const result = analyzeText(text);
    expect(result.metrics.repeatedOpenerCount).toBeGreaterThanOrEqual(2);
  });
});
