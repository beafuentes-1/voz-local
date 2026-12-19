import { NextResponse } from "next/server";
import { getDubbingStatus } from "@/lib/elevenlabs";

export async function GET(
  _request: Request,
  context: { params: Promise<{ id: string }> },
) {
  try {
    const { id } = await context.params;
    if (!id) {
      return NextResponse.json(
        { error: "Identificador de doblaje inválido." },
        { status: 400 },
      );
    }

    const status = await getDubbingStatus(id);
    return NextResponse.json(status);
  } catch (error) {
    const message =
      error instanceof Error ? error.message : "Failed to get dubbing status.";
    return NextResponse.json({ error: message }, { status: 500 });
  }
}
