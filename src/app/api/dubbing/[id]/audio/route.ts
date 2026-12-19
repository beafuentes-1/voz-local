import { NextResponse } from "next/server";
import { getDubbedAudio } from "@/lib/elevenlabs";

export const maxDuration = 60;

export async function GET(
  request: Request,
  context: { params: Promise<{ id: string }> },
) {
  try {
    const { id } = await context.params;
    const { searchParams } = new URL(request.url);
    const lang = searchParams.get("lang")?.trim() || "en";

    if (!id) {
      return NextResponse.json(
        { error: "Identificador de doblaje inválido." },
        { status: 400 },
      );
    }

    const result = await getDubbedAudio(id, lang);

    return new NextResponse(result.audioBuffer, {
      status: 200,
      headers: {
        "Content-Type": result.contentType,
        "Content-Disposition": `inline; filename="vozlocal-dub-${lang}.mp3"`,
        "Cache-Control": "no-store",
      },
    });
  } catch (error) {
    const message =
      error instanceof Error ? error.message : "Failed to fetch dubbed audio.";
    return NextResponse.json({ error: message }, { status: 500 });
  }
}
