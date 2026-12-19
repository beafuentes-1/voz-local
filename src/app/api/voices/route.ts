import { NextResponse } from "next/server";
import { CURATED_DEFAULT_VOICES, listVoices } from "@/lib/elevenlabs";

export async function GET() {
  try {
    const voices = await listVoices();
    if (voices.length === 0) {
      return NextResponse.json({
        voices: CURATED_DEFAULT_VOICES,
        fallback: true,
      });
    }
    return NextResponse.json({ voices, fallback: false });
  } catch (error) {
    const message =
      error instanceof Error ? error.message : "Failed to fetch voices.";
    return NextResponse.json({
      voices: CURATED_DEFAULT_VOICES,
      fallback: true,
      warning: message,
    });
  }
}
