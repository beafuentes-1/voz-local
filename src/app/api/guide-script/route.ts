import { NextResponse } from "next/server";
import { generateGuideScript } from "@/lib/translate";
import { checkRateLimit, rateLimitResponse } from "@/lib/rate-limit";

export const maxDuration = 60;

export async function POST(request: Request) {
  const rate = checkRateLimit(request, { bucket: "text", maxRequests: 60 });
  if (!rate.allowed) return rateLimitResponse(rate.retryAfterSec);

  try {
    const body = (await request.json()) as {
      title?: unknown;
      rawContent?: unknown;
      targetLang?: unknown;
      format?: unknown;
      imageBase64?: unknown;
      imageMimeType?: unknown;
    };

    const title = typeof body.title === "string" ? body.title.trim() : "";
    const rawContent =
      typeof body.rawContent === "string" ? body.rawContent.trim() : "";
    const imageBase64 =
      typeof body.imageBase64 === "string" && body.imageBase64.trim()
        ? body.imageBase64.trim()
        : undefined;
    const imageMimeType =
      typeof body.imageMimeType === "string" && body.imageMimeType.trim()
        ? body.imageMimeType.trim()
        : undefined;

    if (!title && !rawContent && !imageBase64) {
      return NextResponse.json(
        { error: "Agrega un nombre, descripción o foto del menú." },
        { status: 400 },
      );
    }

    const targetLang =
      typeof body.targetLang === "string" && body.targetLang.trim()
        ? body.targetLang.trim()
        : "en";
    const format = body.format === "dialogue" ? "dialogue" : "narration";

    const script = await generateGuideScript({
      title,
      rawContent,
      targetLang,
      format,
      imageBase64,
      imageMimeType,
    });

    return NextResponse.json(script);
  } catch (error) {
    const message =
      error instanceof Error ? error.message : "Failed to build guide script.";
    return NextResponse.json({ error: message }, { status: 500 });
  }
}
