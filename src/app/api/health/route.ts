import { NextResponse } from "next/server";
import {
  DEFAULT_GUEST_VOICE_ID,
  DEFAULT_HOST_VOICE_ID,
} from "@/lib/elevenlabs";

export async function GET() {
  const elevenLabsConfigured = Boolean(process.env.ELEVENLABS_API_KEY?.trim());
  const llmProvider = process.env.OPENAI_API_KEY?.trim()
    ? "openai"
    : process.env.GEMINI_API_KEY?.trim()
      ? "gemini"
      : "builtin";

  return NextResponse.json({
    elevenLabsConfigured,
    llmProvider,
    defaultVoices: {
      host: DEFAULT_HOST_VOICE_ID,
      guest: DEFAULT_GUEST_VOICE_ID,
    },
  });
}
