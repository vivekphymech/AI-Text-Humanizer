import { NextRequest } from "next/server";
import { describe, expect, it } from "vitest";
import { POST as analyzePost } from "@/app/api/analyze/route";
import { GET as healthGet } from "@/app/api/health/route";
import { POST as rewritePost } from "@/app/api/rewrite/route";

describe("API Route Handlers", () => {
  it("GET /api/health returns ok status", async () => {
    const res = healthGet();
    expect(res.status).toBe(200);
    const body = (await res.json()) as { status: string; engine: string };
    expect(body.status).toBe("ok");
    expect(body.engine).toBe("local-editorial-v1");
  });

  it("POST /api/analyze validates input and returns stylometry JSON", async () => {
    const badReq = new NextRequest("http://localhost:3000/api/analyze", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ text: "   " }),
    });
    const badRes = await analyzePost(badReq);
    expect(badRes.status).toBe(400);

    const goodReq = new NextRequest("http://localhost:3000/api/analyze", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        text: "In today's fast-paced world, teams must leverage cutting-edge tools.",
      }),
    });
    const goodRes = await analyzePost(goodReq);
    expect(goodRes.status).toBe(200);
    const body = (await goodRes.json()) as { naturalnessScore: number; flaggedPhrases: unknown[] };
    expect(typeof body.naturalnessScore).toBe("number");
    expect(body.flaggedPhrases.length).toBeGreaterThanOrEqual(2);
  });

  it("POST /api/rewrite rewrites draft and protects grammatical agreement", async () => {
    const req = new NextRequest("http://localhost:3000/api/rewrite", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        text: "Teams must leverage cutting-edge caching in order to keep latency low.",
        options: { tone: "editorial", strength: "balanced" },
      }),
    });
    const res = await rewritePost(req);
    expect(res.status).toBe(200);
    const body = (await res.json()) as {
      revisedText: string;
      before: { naturalnessScore: number };
      after: { naturalnessScore: number };
    };
    expect(body.revisedText).not.toContain("draws on");
    expect(body.after.naturalnessScore).toBeGreaterThanOrEqual(body.before.naturalnessScore);
  });
});
