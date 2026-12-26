import { NextResponse } from "next/server";
import { getOpenRouterModel, isOpenRouterConfigured } from "@/lib/rewrite/openrouter";

export function GET() {
  return NextResponse.json({
    status: "ok",
    engine: "local-editorial-v1",
    openRouterConfigured: isOpenRouterConfigured(),
    openRouterModel: getOpenRouterModel(),
    maxPasses: 4,
    timestamp: new Date().toISOString(),
  });
}
