import { NextResponse } from "next/server";
import { generateSoundEffect } from "@/lib/elevenlabs";
import { checkRateLimit, rateLimitResponse } from "@/lib/rate-limit";

export const maxDuration = 60;
const MAX_PROMPT_CHARS = 500;

export async function POST(request: Request) {
  const rate = checkRateLimit(request, { bucket: "audio", maxRequests: 40 });
  if (!rate.allowed) return rateLimitResponse(rate.retryAfterSec);

  try {
    const body = (await request.json()) as {
      prompt?: unknown;
      durationSeconds?: unknown;
    };

    const prompt = typeof body.prompt === "string" ? body.prompt.trim() : "";
    if (!prompt) {
      return NextResponse.json(
        { error: "Describe el ambiente sonoro que deseas generar." },
        { status: 400 },
      );
    }
    if (prompt.length > MAX_PROMPT_CHARS) {
      return NextResponse.json(
        {
          error:
            "La descripción del ambiente supera el límite (500 caracteres).",
        },
        { status: 400 },
      );
    }

    const durationSeconds =
      typeof body.durationSeconds === "number" &&
      Number.isFinite(body.durationSeconds)
        ? body.durationSeconds
        : 12;

    const result = await generateSoundEffect({ prompt, durationSeconds });

    return new NextResponse(result.audioBuffer, {
      status: 200,
      headers: {
        "Content-Type": result.contentType,
        "X-Model-Used": "sound-generation",
        "Cache-Control": "no-store",
      },
    });
  } catch (error) {
    const message =
      error instanceof Error ? error.message : "Sound generation failed.";
    return NextResponse.json({ error: message }, { status: 500 });
  }
}
