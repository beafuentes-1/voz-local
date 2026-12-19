import { NextResponse } from "next/server";
import { generateSoundEffect } from "@/lib/elevenlabs";

export async function POST(request: Request) {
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
