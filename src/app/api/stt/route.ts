import { NextResponse } from "next/server";
import { transcribeAudio } from "@/lib/elevenlabs";
import { checkRateLimit, rateLimitResponse } from "@/lib/rate-limit";

export const maxDuration = 60;
const MAX_AUDIO_BYTES = 4.5 * 1024 * 1024;

export async function POST(request: Request) {
  const rate = checkRateLimit(request, { bucket: "audio", maxRequests: 40 });
  if (!rate.allowed) return rateLimitResponse(rate.retryAfterSec);

  try {
    const formData = await request.formData();
    const audio = formData.get("audio");
    const languageCodeRaw = formData.get("languageCode");
    const languageCode =
      typeof languageCodeRaw === "string" && languageCodeRaw.trim()
        ? languageCodeRaw.trim()
        : undefined;

    if (!(audio instanceof File) || audio.size === 0) {
      return NextResponse.json(
        { error: "Se requiere un archivo de audio válido." },
        { status: 400 },
      );
    }
    if (audio.size > MAX_AUDIO_BYTES) {
      return NextResponse.json(
        { error: "El archivo de audio supera el límite de 4.5 MB." },
        { status: 413 },
      );
    }

    const result = await transcribeAudio({
      file: audio,
      fileName: audio.name || "recording.webm",
      languageCode,
    });

    return NextResponse.json(result);
  } catch (error) {
    const message =
      error instanceof Error ? error.message : "Failed to transcribe audio.";
    return NextResponse.json({ error: message }, { status: 500 });
  }
}
