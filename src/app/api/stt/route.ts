import { NextResponse } from "next/server";
import { transcribeAudio } from "@/lib/elevenlabs";

export async function POST(request: Request) {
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
