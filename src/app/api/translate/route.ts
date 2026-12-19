import { NextResponse } from "next/server";
import { translateText } from "@/lib/translate";
import { checkRateLimit, rateLimitResponse } from "@/lib/rate-limit";

export const maxDuration = 60;

export async function POST(request: Request) {
  const rate = checkRateLimit(request, { bucket: "text", maxRequests: 60 });
  if (!rate.allowed) return rateLimitResponse(rate.retryAfterSec);

  try {
    const body = (await request.json()) as {
      text?: unknown;
      sourceLang?: unknown;
      targetLang?: unknown;
    };

    const text = typeof body.text === "string" ? body.text.trim() : "";
    const sourceLang =
      typeof body.sourceLang === "string" && body.sourceLang.trim()
        ? body.sourceLang.trim()
        : "es";
    const targetLang =
      typeof body.targetLang === "string" && body.targetLang.trim()
        ? body.targetLang.trim()
        : "en";

    if (!text) {
      return NextResponse.json(
        { error: "El texto a traducir es obligatorio." },
        { status: 400 },
      );
    }

    const result = await translateText({ text, sourceLang, targetLang });
    return NextResponse.json(result);
  } catch (error) {
    const message =
      error instanceof Error ? error.message : "Translation failed.";
    return NextResponse.json({ error: message }, { status: 500 });
  }
}
