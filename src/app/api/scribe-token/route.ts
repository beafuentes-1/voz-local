import { NextResponse } from "next/server";
import { createRealtimeScribeToken } from "@/lib/elevenlabs";

export async function POST() {
  try {
    const result = await createRealtimeScribeToken();
    return NextResponse.json(result);
  } catch (error) {
    const message =
      error instanceof Error
        ? error.message
        : "Failed to create realtime Scribe token.";
    return NextResponse.json({ error: message }, { status: 500 });
  }
}
