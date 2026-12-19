import { NextResponse } from "next/server";
import {
  DEFAULT_GUEST_VOICE_ID,
  DEFAULT_HOST_VOICE_ID,
  synthesizeDialogue,
} from "@/lib/elevenlabs";
import { checkRateLimit, rateLimitResponse } from "@/lib/rate-limit";

export const maxDuration = 60;
const MAX_DIALOGUE_TURNS = 8;
const MAX_DIALOGUE_CHARS = 2500;

export async function POST(request: Request) {
  const rate = checkRateLimit(request, { bucket: "audio", maxRequests: 40 });
  if (!rate.allowed) return rateLimitResponse(rate.retryAfterSec);

  try {
    const body = (await request.json()) as {
      turns?: Array<{
        speaker?: unknown;
        text?: unknown;
        voiceId?: unknown;
      }>;
      hostVoiceId?: unknown;
      guestVoiceId?: unknown;
    };

    const hostVoiceId =
      typeof body.hostVoiceId === "string" && body.hostVoiceId.trim()
        ? body.hostVoiceId.trim()
        : DEFAULT_HOST_VOICE_ID;
    const guestVoiceId =
      typeof body.guestVoiceId === "string" && body.guestVoiceId.trim()
        ? body.guestVoiceId.trim()
        : DEFAULT_GUEST_VOICE_ID;

    if (!Array.isArray(body.turns) || body.turns.length === 0) {
      return NextResponse.json(
        { error: "Se requiere al menos un turno de diálogo." },
        { status: 400 },
      );
    }

    const turns = body.turns
      .filter((t) => typeof t?.text === "string" && t.text.trim().length > 0)
      .slice(0, MAX_DIALOGUE_TURNS)
      .map((t, index) => {
        const speakerVoice =
          t.speaker === "guest"
            ? guestVoiceId
            : t.speaker === "host"
              ? hostVoiceId
              : index % 2 === 0
                ? hostVoiceId
                : guestVoiceId;
        return {
          text: String(t.text).trim(),
          voiceId:
            typeof t.voiceId === "string" && t.voiceId.trim()
              ? t.voiceId.trim()
              : speakerVoice,
        };
      });

    const totalChars = turns.reduce((sum, turn) => sum + turn.text.length, 0);
    if (turns.length === 0) {
      return NextResponse.json(
        { error: "Se requiere al menos un turno de diálogo con texto." },
        { status: 400 },
      );
    }
    if (totalChars > MAX_DIALOGUE_CHARS) {
      return NextResponse.json(
        { error: "El guión supera el límite permitido (2,500 caracteres)." },
        { status: 400 },
      );
    }

    const result = await synthesizeDialogue({ turns });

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
      error instanceof Error ? error.message : "Dialogue synthesis failed.";
    return NextResponse.json({ error: message }, { status: 500 });
  }
}
