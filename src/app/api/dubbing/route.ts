import { NextResponse } from "next/server";
import { createDubbingJob } from "@/lib/elevenlabs";
import { checkRateLimit, rateLimitResponse } from "@/lib/rate-limit";

export const maxDuration = 60;
const MAX_CLIP_BYTES = 4.5 * 1024 * 1024;

export async function POST(request: Request) {
  const rate = checkRateLimit(request, { bucket: "dubbing", maxRequests: 8 });
  if (!rate.allowed) return rateLimitResponse(rate.retryAfterSec);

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
    if (file.size > MAX_CLIP_BYTES) {
      return NextResponse.json(
        {
          error:
            "El clip supera el límite de 4.5 MB. Usa un clip de 5 a 25 segundos.",
        },
        { status: 413 },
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
