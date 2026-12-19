import { NextResponse } from "next/server";
import {
  DEFAULT_GUEST_VOICE_ID,
  DEFAULT_HOST_VOICE_ID,
  synthesizeDialogue,
} from "@/lib/elevenlabs";

export async function POST(request: Request) {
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
