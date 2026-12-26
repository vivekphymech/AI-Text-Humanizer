import { NextResponse } from "next/server";

export function GET() {
  return NextResponse.json({
    status: "ok",
    engine: "local-editorial-v1",
    timestamp: new Date().toISOString(),
  });
}
