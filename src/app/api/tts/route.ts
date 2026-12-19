import { NextResponse } from "next/server";
import { synthesizeSpeech } from "@/lib/elevenlabs";
import { checkRateLimit, rateLimitResponse } from "@/lib/rate-limit";

export const maxDuration = 60;
const MAX_TTS_CHARS = 1500;

export async function POST(request: Request) {
  const rate = checkRateLimit(request, { bucket: "audio", maxRequests: 40 });
  if (!rate.allowed) return rateLimitResponse(rate.retryAfterSec);

  try {
    const body = (await request.json()) as {
      text?: unknown;
      voiceId?: unknown;
      mode?: unknown;
      languageCode?: unknown;
    };

    const text = typeof body.text === "string" ? body.text.trim() : "";
    if (!text) {
      return NextResponse.json(
        { error: "El texto para síntesis de voz es obligatorio." },
        { status: 400 },
      );
    }
    if (text.length > MAX_TTS_CHARS) {
      return NextResponse.json(
        { error: "El texto supera el límite permitido (1,500 caracteres)." },
        { status: 400 },
      );
    }

    const result = await synthesizeSpeech({
      text,
      voiceId: typeof body.voiceId === "string" ? body.voiceId : undefined,
      mode: body.mode === "turbo" ? "turbo" : "expressive",
      languageCode:
        typeof body.languageCode === "string" ? body.languageCode : undefined,
    });

    return new NextResponse(result.audioBuffer, {
      status: 200,
      headers: {
        "Content-Type": result.contentType,
        "X-Model-Used": result.modelUsed,
        "Cache-Control": "no-store",
      },
    });
  } catch (error) {
    const message =
      error instanceof Error ? error.message : "Speech synthesis failed.";
    return NextResponse.json({ error: message }, { status: 500 });
  }
}
