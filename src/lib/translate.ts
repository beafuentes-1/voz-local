export type TranslationProvider = "passthrough" | "openai" | "gemini" | "mymemory" | "fallback";

export interface ScriptTurn {
  speaker: "host" | "guest";
  text: string;
}

export interface GuideScriptResult {
  summary: string;
  narration: string;
  turns: ScriptTurn[];
  provider: TranslationProvider;
  usedVision: boolean;
}

const LANGUAGE_NAMES: Record<string, string> = {
  es: "Spanish (warm, natural Salvadoran/Latin American hospitality tone)",
  en: "English (warm, natural hospitality tone)",
  fr: "French (warm, natural hospitality tone)",
  de: "German (warm, natural hospitality tone)",
  pt: "Portuguese (warm, natural hospitality tone)",
  ja: "Japanese (polite, warm hospitality tone)",
  it: "Italian (warm, natural hospitality tone)",
};

const HOSPITALITY_SYSTEM_PROMPT = `You are a warm, accurate real-time hospitality interpreter for local businesses and tourism in El Salvador.
Translate concisely and naturally for spoken conversation.
Preserve authentic Salvadoran cultural, culinary, and geographic names such as pupusas, loroco, curtido, salsa roja, horchata de morro, atol de elote, El Tunco, Ataco, Olocuilta, Suchitoto, and Ilamatepec (briefly explaining dishes only if helpful for clarity).
Return ONLY the translated text without quotes, labels, or commentary.`;

function getLanguageName(code: string): string {
  return LANGUAGE_NAMES[code] || code;
}

function stripJsonFences(raw: string): string {
  return raw
    .replace(/^```json\s*/i, "")
    .replace(/^```\s*/i, "")
    .replace(/\s*```$/i, "")
    .trim();
}

async function translateWithOpenAI(
  text: string,
  sourceLang: string,
  targetLang: string,
): Promise<string> {
  const apiKey = process.env.OPENAI_API_KEY?.trim();
  if (!apiKey) throw new Error("Missing OPENAI_API_KEY");

  const response = await fetch("https://api.openai.com/v1/chat/completions", {
    method: "POST",
    headers: {
      Authorization: `Bearer ${apiKey}`,
      "Content-Type": "application/json",
    },
    body: JSON.stringify({
      model: "gpt-4o-mini",
      temperature: 0.3,
      messages: [
        { role: "system", content: HOSPITALITY_SYSTEM_PROMPT },
        {
          role: "user",
          content: `Translate from ${getLanguageName(sourceLang)} to ${getLanguageName(targetLang)}:\n\n${text}`,
        },
      ],
    }),
  });

  if (!response.ok) {
    throw new Error(`OpenAI translate failed (${response.status})`);
  }

  const data = (await response.json()) as {
    choices?: Array<{ message?: { content?: string } }>;
  };
  const content = data.choices?.[0]?.message?.content?.trim();
  if (!content) throw new Error("OpenAI returned an empty translation.");
  return content;
}

async function translateWithGemini(
  text: string,
  sourceLang: string,
  targetLang: string,
): Promise<string> {
  const apiKey = process.env.GEMINI_API_KEY?.trim();
  if (!apiKey) throw new Error("Missing GEMINI_API_KEY");

  const response = await fetch(
    `https://generativelanguage.googleapis.com/v1beta/models/gemini-2.5-flash:generateContent?key=${encodeURIComponent(apiKey)}`,
    {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        systemInstruction: {
          parts: [{ text: HOSPITALITY_SYSTEM_PROMPT }],
        },
        contents: [
          {
            role: "user",
            parts: [
              {
                text: `Translate from ${getLanguageName(sourceLang)} to ${getLanguageName(targetLang)}:\n\n${text}`,
              },
            ],
          },
        ],
      }),
    },
  );

  if (!response.ok) {
    throw new Error(`Gemini translate failed (${response.status})`);
  }

  const data = (await response.json()) as {
    candidates?: Array<{
      content?: { parts?: Array<{ text?: string }> };
    }>;
  };
  const content = data.candidates?.[0]?.content?.parts?.[0]?.text?.trim();
  if (!content) throw new Error("Gemini returned an empty translation.");
  return content;
}

function splitTextIntoChunks(text: string, maxLength = 450): string[] {
  if (text.length <= maxLength) return [text];
  const sentences = text.split(/(?<=[.!?])\s+/);
  const chunks: string[] = [];
  let current = "";

  for (const sentence of sentences) {
    const candidate = current ? `${current} ${sentence}` : sentence;
    if (candidate.length <= maxLength) {
      current = candidate;
    } else {
      if (current) chunks.push(current);
      if (sentence.length <= maxLength) {
        current = sentence;
      } else {
        for (let i = 0; i < sentence.length; i += maxLength) {
          chunks.push(sentence.slice(i, i + maxLength));
        }
        current = "";
      }
    }
  }
  if (current) chunks.push(current);
  return chunks;
}

async function translateChunkWithMyMemory(
  chunk: string,
  sourceLang: string,
  targetLang: string,
): Promise<string> {
  const pair = `${sourceLang}|${targetLang}`;
  const url = `https://api.mymemory.translated.net/get?q=${encodeURIComponent(chunk)}&langpair=${encodeURIComponent(pair)}`;
  const response = await fetch(url, { cache: "no-store" });
  if (!response.ok) {
    throw new Error(`MyMemory translate failed (${response.status})`);
  }
  const data = (await response.json()) as {
    responseStatus?: number | string;
    responseData?: { translatedText?: string };
  };
  if (
    data.responseStatus !== undefined &&
    Number(data.responseStatus) !== 200
  ) {
    throw new Error(`MyMemory returned status ${data.responseStatus}`);
  }
  const translated = data.responseData?.translatedText?.trim();
  if (!translated) {
    throw new Error("MyMemory returned an empty translation.");
  }
  const upper = translated.toUpperCase();
  if (
    upper.startsWith("MYMEMORY WARNING") ||
    upper.startsWith("PLEASE SELECT TWO DISTINCT LANGUAGES")
  ) {
    throw new Error(`MyMemory warning: ${translated}`);
  }
  return translated;
}

async function translateWithMyMemory(
  text: string,
  sourceLang: string,
  targetLang: string,
): Promise<string> {
  const chunks = splitTextIntoChunks(text, 450);
  const translatedChunks: string[] = [];
  for (const chunk of chunks) {
    translatedChunks.push(
      await translateChunkWithMyMemory(chunk, sourceLang, targetLang),
    );
  }
  return translatedChunks.join(" ").trim();
}

export async function translateText(options: {
  text: string;
  sourceLang: string;
  targetLang: string;
}): Promise<{
  translatedText: string;
  provider: TranslationProvider;
  warning?: string;
}> {
  const cleanText = options.text.trim();
  if (!cleanText) {
    return { translatedText: "", provider: "passthrough" };
  }
  if (options.sourceLang === options.targetLang) {
    return { translatedText: cleanText, provider: "passthrough" };
  }

  if (process.env.OPENAI_API_KEY?.trim()) {
    try {
      const translatedText = await translateWithOpenAI(
        cleanText,
        options.sourceLang,
        options.targetLang,
      );
      return { translatedText, provider: "openai" };
    } catch {
      // Continue to next available provider
    }
  }

  if (process.env.GEMINI_API_KEY?.trim()) {
    try {
      const translatedText = await translateWithGemini(
        cleanText,
        options.sourceLang,
        options.targetLang,
      );
      return { translatedText, provider: "gemini" };
    } catch {
      // Continue to next available provider
    }
  }

  try {
    const translatedText = await translateWithMyMemory(
      cleanText,
      options.sourceLang,
      options.targetLang,
    );
    return { translatedText, provider: "mymemory" };
  } catch {
    return {
      translatedText: cleanText,
      provider: "fallback",
      warning:
        "No se pudo conectar al servicio de traducción; se usó el texto original.",
    };
  }
}

function normalizeScriptJson(raw: string): Omit<GuideScriptResult, "provider" | "usedVision"> | null {
  try {
    const parsed = JSON.parse(stripJsonFences(raw)) as {
      summary?: unknown;
      narration?: unknown;
      turns?: Array<{ speaker?: unknown; text?: unknown }>;
    };
    if (typeof parsed.narration !== "string" || !parsed.narration.trim()) {
      return null;
    }
    const turns: ScriptTurn[] = Array.isArray(parsed.turns)
      ? parsed.turns
          .filter((t) => typeof t?.text === "string" && t.text.trim().length > 0)
          .slice(0, 6)
          .map((t, index) => ({
            speaker: t.speaker === "guest" ? "guest" : t.speaker === "host" ? "host" : index % 2 === 0 ? "host" : "guest",
            text: String(t.text).trim(),
          }))
      : [];

    return {
      summary:
        typeof parsed.summary === "string" && parsed.summary.trim()
          ? parsed.summary.trim()
          : parsed.narration.trim().slice(0, 140),
      narration: parsed.narration.trim(),
      turns:
        turns.length >= 2
          ? turns
          : [
              { speaker: "host", text: parsed.narration.trim() },
              {
                speaker: "guest",
                text: "¡Qué excelente recomendación! Gracias por compartirlo.",
              },
            ],
    };
  } catch {
    return null;
  }
}

function buildGuidePrompt(options: {
  title: string;
  rawContent: string;
  targetLang: string;
  format: "narration" | "dialogue";
  hasImage: boolean;
}): string {
  const languageLabel = getLanguageName(options.targetLang);
  return `You are creating an expressive hospitality audio guide for a business or destination in El Salvador.
Target output language: ${languageLabel}.
Preferred format: ${options.format}.
Place/business title: ${options.title || "Local experience in El Salvador"}.
${options.rawContent ? `Source notes/menu:\n${options.rawContent}` : "Read the attached menu or flyer image to extract highlights, prices, and specialties."}
${options.hasImage ? "Also inspect the attached image and weave accurate visible highlights into the guide." : ""}

Keep authentic Salvadoran dish and place names intact (pupusas, loroco, curtido, horchata de morro, El Tunco, Ataco, Olocuilta, Ilamatepec).
Return ONLY valid JSON with this exact shape:
{
  "summary": "1 crisp sentence inviting the visitor",
  "narration": "65 to 90 words of vivid, warm, ready-to-speak audio guide copy in ${languageLabel}",
  "turns": [
    { "speaker": "host", "text": "Warm opening introducing the spot (1-2 short sentences)" },
    { "speaker": "guest", "text": "Curious tourist question about what to try or do first (1 short sentence)" },
    { "speaker": "host", "text": "Specific recommendation from the notes/menu with sensory detail (2 short sentences)" },
    { "speaker": "guest", "text": "Enthusiastic closing reaction (1 short sentence)" }
  ]
}`;
}

export async function generateGuideScript(options: {
  title: string;
  rawContent: string;
  targetLang: string;
  format: "narration" | "dialogue";
  imageBase64?: string;
  imageMimeType?: string;
}): Promise<GuideScriptResult> {
  const hasImage = Boolean(options.imageBase64 && options.imageMimeType);
  const prompt = buildGuidePrompt({
    title: options.title,
    rawContent: options.rawContent,
    targetLang: options.targetLang,
    format: options.format,
    hasImage,
  });

  if (process.env.OPENAI_API_KEY?.trim()) {
    try {
      const userContent: Array<Record<string, unknown>> = [
        { type: "text", text: prompt },
      ];
      if (hasImage && options.imageBase64 && options.imageMimeType) {
        userContent.push({
          type: "image_url",
          image_url: {
            url: `data:${options.imageMimeType};base64,${options.imageBase64}`,
          },
        });
      }

      const response = await fetch("https://api.openai.com/v1/chat/completions", {
        method: "POST",
        headers: {
          Authorization: `Bearer ${process.env.OPENAI_API_KEY.trim()}`,
          "Content-Type": "application/json",
        },
        body: JSON.stringify({
          model: "gpt-4o-mini",
          temperature: 0.6,
          response_format: { type: "json_object" },
          messages: [{ role: "user", content: userContent }],
        }),
      });

      if (response.ok) {
        const data = (await response.json()) as {
          choices?: Array<{ message?: { content?: string } }>;
        };
        const raw = data.choices?.[0]?.message?.content || "";
        const normalized = normalizeScriptJson(raw);
        if (normalized) {
          return { ...normalized, provider: "openai", usedVision: hasImage };
        }
      }
    } catch {
      // Fall through to Gemini or built-in generator
    }
  }

  if (process.env.GEMINI_API_KEY?.trim()) {
    try {
      const parts: Array<Record<string, unknown>> = [{ text: prompt }];
      if (hasImage && options.imageBase64 && options.imageMimeType) {
        parts.push({
          inlineData: {
            mimeType: options.imageMimeType,
            data: options.imageBase64,
          },
        });
      }

      const response = await fetch(
        `https://generativelanguage.googleapis.com/v1beta/models/gemini-2.5-flash:generateContent?key=${encodeURIComponent(process.env.GEMINI_API_KEY.trim())}`,
        {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({
            contents: [{ role: "user", parts }],
            generationConfig: {
              temperature: 0.6,
              responseMimeType: "application/json",
            },
          }),
        },
      );

      if (response.ok) {
        const data = (await response.json()) as {
          candidates?: Array<{
            content?: { parts?: Array<{ text?: string }> };
          }>;
        };
        const raw = data.candidates?.[0]?.content?.parts?.[0]?.text || "";
        const normalized = normalizeScriptJson(raw);
        if (normalized) {
          return { ...normalized, provider: "gemini", usedVision: hasImage };
        }
      }
    } catch {
      // Fall through to built-in generator
    }
  }

  // Built-in zero-key hospitality script builder (works with ELEVENLABS_API_KEY alone).
  const safeTitle = options.title.trim() || "este rincón de El Salvador";
  const compactDetails = options.rawContent
    .split(/\n+/)
    .map((line) => line.replace(/^[-•*]\s*/, "").trim())
    .filter(Boolean)
    .slice(0, 4)
    .join(". ");

  const detailSentence =
    compactDetails ||
    "Aquí encontrarás sabores locales, atención cercana y una experiencia auténtica salvadoreña";

  const baseSummary = `Bienvenido a ${safeTitle}, una parada imperdible en El Salvador.`;
  const baseNarration = `¡Bienvenido a ${safeTitle}! ${detailSentence}. Tómate tu tiempo para disfrutar el ambiente local y pregúntanos si deseas recomendaciones o ayuda en tu idioma. ¡Será un gusto atenderte en El Salvador!`;
  const baseTurns: ScriptTurn[] = [
    {
      speaker: "host",
      text: `¡Qué alegría recibirte en ${safeTitle}! Esta es una de nuestras paradas favoritas para sentir el sabor auténtico de El Salvador.`,
    },
    {
      speaker: "guest",
      text: "¡Se siente increíble el ambiente! ¿Qué me recomiendas probar o hacer primero?",
    },
    {
      speaker: "host",
      text: `${detailSentence}. Todo se prepara con mucho cariño para que vivas una experiencia local inolvidable.`,
    },
    {
      speaker: "guest",
      text: "¡Me encanta! Definitivamente voy a empezar por ahí. Muchas gracias.",
    },
  ];

  if (options.targetLang === "es") {
    return {
      summary: baseSummary,
      narration: baseNarration,
      turns: baseTurns,
      provider: "passthrough",
      usedVision: false,
    };
  }

  if (options.format === "narration") {
    const [summaryRes, narrationRes] = await Promise.all([
      translateText({
        text: baseSummary,
        sourceLang: "es",
        targetLang: options.targetLang,
      }),
      translateText({
        text: baseNarration,
        sourceLang: "es",
        targetLang: options.targetLang,
      }),
    ]);

    return {
      summary: summaryRes.translatedText,
      narration: narrationRes.translatedText,
      turns: baseTurns,
      provider: narrationRes.provider,
      usedVision: false,
    };
  }

  const [summaryRes, ...turnResults] = await Promise.all([
    translateText({
      text: baseSummary,
      sourceLang: "es",
      targetLang: options.targetLang,
    }),
    ...baseTurns.map((turn) =>
      translateText({
        text: turn.text,
        sourceLang: "es",
        targetLang: options.targetLang,
      }),
    ),
  ]);

  const translatedTurns = baseTurns.map((turn, idx) => ({
    speaker: turn.speaker,
    text: turnResults[idx]?.translatedText || turn.text,
  }));

  return {
    summary: summaryRes.translatedText,
    narration: translatedTurns.map((turn) => turn.text).join(" "),
    turns: translatedTurns,
    provider: turnResults[0]?.provider || summaryRes.provider,
    usedVision: false,
  };
}
