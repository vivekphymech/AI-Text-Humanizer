import { NextRequest, NextResponse } from "next/server";
import { analyzeText } from "@/lib/analysis";
import { analyzeRequestSchema } from "@/lib/validation/schemas";

export async function POST(req: NextRequest) {
  let body: unknown;
  try {
    body = await req.json();
  } catch {
    return NextResponse.json(
      { error: "Request body must be valid JSON." },
      { status: 400 },
    );
  }

  const parsed = analyzeRequestSchema.safeParse(body);
  if (!parsed.success) {
    const message = parsed.error.issues[0]?.message ?? "Invalid analysis request.";
    return NextResponse.json({ error: message }, { status: 400 });
  }

  const analysis = analyzeText(parsed.data.text);
  return NextResponse.json(analysis, { status: 200 });
}
