import { NextResponse } from "next/server";
import { createDubbingJob } from "@/lib/elevenlabs";

export async function POST(request: Request) {
  try {
    const formData = await request.formData();
    const file = formData.get("file");
    const sourceLangRaw = formData.get("sourceLang");
    const targetLangRaw = formData.get("targetLang");

    if (!(file instanceof File) || file.size === 0) {
      return NextResponse.json(
        { error: "Sube o graba un clip de audio o video." },
        { status: 400 },
      );
    }

    const targetLang =
      typeof targetLangRaw === "string" && targetLangRaw.trim()
        ? targetLangRaw.trim()
        : "en";
    const sourceLang =
      typeof sourceLangRaw === "string" && sourceLangRaw.trim()
        ? sourceLangRaw.trim()
        : "auto";

    const result = await createDubbingJob({
      file,
      fileName: file.name || "clip.webm",
      sourceLang,
      targetLang,
    });

    return NextResponse.json(result);
  } catch (error) {
    const message =
      error instanceof Error ? error.message : "Failed to start dubbing job.";
    return NextResponse.json({ error: message }, { status: 500 });
  }
}
