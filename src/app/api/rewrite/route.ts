import { NextRequest, NextResponse } from "next/server";
import { rewriteText } from "@/lib/rewrite";
import { rewriteRequestSchema } from "@/lib/validation/schemas";

export const maxDuration = 60;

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

  const parsed = rewriteRequestSchema.safeParse(body);
  if (!parsed.success) {
    const message = parsed.error.issues[0]?.message ?? "Invalid rewrite request.";
    return NextResponse.json({ error: message }, { status: 400 });
  }

  const result = await rewriteText(parsed.data.text, parsed.data.options);
  return NextResponse.json(result, { status: 200 });
}
