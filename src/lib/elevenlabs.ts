const ELEVENLABS_BASE_URL = "https://api.elevenlabs.io/v1";

export const TTS_TURBO_MODELS = [
  "eleven_v4_turbo",
  "eleven_flash_v2_5",
  "eleven_multilingual_v2",
] as const;

export const TTS_EXPRESSIVE_MODELS = [
  "eleven_v4",
  "eleven_multilingual_v2",
] as const;

export const STT_MODELS = [
  "scribe_v3",
  "scribe_v2",
  "scribe_v1",
] as const;

export const DEFAULT_HOST_VOICE_ID =
  process.env.ELEVENLABS_HOST_VOICE_ID || "EXAVITQu4vr4xnSDxMaL";

export const DEFAULT_GUEST_VOICE_ID =
  process.env.ELEVENLABS_GUEST_VOICE_ID || "JBFqnCBsd6RMkjVDRZzb";

export const CURATED_DEFAULT_VOICES: VoiceSummary[] = [
  {
    voiceId: "EXAVITQu4vr4xnSDxMaL",
    name: "Sarah",
    category: "premade",
    accent: "multilingual",
    previewUrl: null,
  },
  {
    voiceId: "JBFqnCBsd6RMkjVDRZzb",
    name: "George",
    category: "premade",
    accent: "multilingual",
    previewUrl: null,
  },
  {
    voiceId: "FGY2WhTYpPnrIDTdsKH5",
    name: "Laura",
    category: "premade",
    accent: "multilingual",
    previewUrl: null,
  },
  {
    voiceId: "CwhRBWXzGAHq8TQ4Fs17",
    name: "Roger",
    category: "premade",
    accent: "multilingual",
    previewUrl: null,
  },
  {
    voiceId: "SAz9YHcvj6GT2YYXdXww",
    name: "River",
    category: "premade",
    accent: "multilingual",
    previewUrl: null,
  },
  {
    voiceId: "pFZP5JQG7iQjIQuC4Bku",
    name: "Lily",
    category: "premade",
    accent: "multilingual",
    previewUrl: null,
  },
];

export interface DialogueTurnInput {
  text: string;
  voiceId: string;
}

export interface VoiceSummary {
  voiceId: string;
  name: string;
  category: string;
  accent: string;
  previewUrl: string | null;
}

export interface DubbingStatusResult {
  dubbingId: string;
  status: string;
  targetLanguages: string[];
  error: string | null;
}

export function getApiKey(): string {
  const apiKey = process.env.ELEVENLABS_API_KEY?.trim();
  if (!apiKey) {
    throw new Error(
      "ELEVENLABS_API_KEY is not configured. Copy .env.example to .env.local and add your ElevenLabs API key.",
    );
  }
  return apiKey;
}

function isModelFallbackError(status: number, bodyText: string): boolean {
  const normalized = bodyText.toLowerCase();
  if (status === 403) {
    return (
      normalized.includes("model") ||
      normalized.includes("tier") ||
      normalized.includes("plan") ||
      normalized.includes("dialogue") ||
      normalized.includes("feature") ||
      normalized.includes("permission")
    );
  }
  if (status !== 400 && status !== 404 && status !== 422) {
    return false;
  }
  return (
    normalized.includes("model") ||
    normalized.includes("unsupported") ||
    normalized.includes("not found") ||
    normalized.includes("not_found") ||
    normalized.includes("access") ||
    normalized.includes("invalid") ||
    normalized.includes("deprecated")
  );
}

function concatAudioBuffers(chunks: ArrayBuffer[]): ArrayBuffer {
  const totalLength = chunks.reduce((sum, chunk) => sum + chunk.byteLength, 0);
  const merged = new Uint8Array(totalLength);
  let offset = 0;
  for (const chunk of chunks) {
    merged.set(new Uint8Array(chunk), offset);
    offset += chunk.byteLength;
  }
  return merged.buffer;
}

async function readErrorBody(response: Response): Promise<string> {
  try {
    return await response.text();
  } catch {
    return "";
  }
}

export async function synthesizeSpeech(options: {
  text: string;
  voiceId?: string;
  mode?: "turbo" | "expressive";
  languageCode?: string;
}): Promise<{
  audioBuffer: ArrayBuffer;
  contentType: string;
  modelUsed: string;
}> {
  const apiKey = getApiKey();
  const voiceId = options.voiceId?.trim() || DEFAULT_HOST_VOICE_ID;
  const models =
    options.mode === "turbo" ? TTS_TURBO_MODELS : TTS_EXPRESSIVE_MODELS;

  let lastError = "Unable to synthesize speech with ElevenLabs.";

  for (let i = 0; i < models.length; i++) {
    const modelId = models[i];
    const body: Record<string, unknown> = {
      text: options.text,
      model_id: modelId,
      voice_settings: {
        stability: options.mode === "turbo" ? 0.45 : 0.4,
        similarity_boost: 0.78,
        style: options.mode === "turbo" ? 0.15 : 0.35,
        use_speaker_boost: true,
      },
    };

    if (
      options.languageCode &&
      options.languageCode !== "auto" &&
      modelId !== "eleven_multilingual_v2"
    ) {
      body.language_code = options.languageCode;
    }

    const response = await fetch(
      `${ELEVENLABS_BASE_URL}/text-to-speech/${encodeURIComponent(voiceId)}?output_format=mp3_44100_128`,
      {
        method: "POST",
        headers: {
          "xi-api-key": apiKey,
          "Content-Type": "application/json",
          Accept: "audio/mpeg",
        },
        body: JSON.stringify(body),
      },
    );

    if (response.ok) {
      const audioBuffer = await response.arrayBuffer();
      return {
        audioBuffer,
        contentType: response.headers.get("content-type") || "audio/mpeg",
        modelUsed: modelId,
      };
    }

    const errText = await readErrorBody(response);
    lastError = `ElevenLabs TTS error (${response.status}): ${errText.slice(0, 300)}`;

    const hasFallback = i < models.length - 1;
    if (!hasFallback || !isModelFallbackError(response.status, errText)) {
      throw new Error(lastError);
    }
  }

  throw new Error(lastError);
}

export async function synthesizeDialogue(options: {
  turns: DialogueTurnInput[];
}): Promise<{
  audioBuffer: ArrayBuffer;
  contentType: string;
  modelUsed: string;
}> {
  const apiKey = getApiKey();
  const validTurns = options.turns.filter((t) => t.text.trim().length > 0);
  if (validTurns.length === 0) {
    throw new Error("At least one dialogue turn with text is required.");
  }

  const response = await fetch(
    `${ELEVENLABS_BASE_URL}/text-to-dialogue?output_format=mp3_44100_128`,
    {
      method: "POST",
      headers: {
        "xi-api-key": apiKey,
        "Content-Type": "application/json",
        Accept: "audio/mpeg",
      },
      body: JSON.stringify({
        model_id: "eleven_v4",
        inputs: validTurns.map((turn) => ({
          text: turn.text.trim(),
          voice_id: turn.voiceId.trim() || DEFAULT_HOST_VOICE_ID,
        })),
      }),
    },
  );

  if (response.ok) {
    const audioBuffer = await response.arrayBuffer();
    return {
      audioBuffer,
      contentType: response.headers.get("content-type") || "audio/mpeg",
      modelUsed: "eleven_v4 (text-to-dialogue)",
    };
  }

  const errText = await readErrorBody(response);
  if (!isModelFallbackError(response.status, errText)) {
    throw new Error(
      `ElevenLabs dialogue error (${response.status}): ${errText.slice(0, 300)}`,
    );
  }

  // Fallback: synthesize each turn sequentially with expressive TTS and merge MP3 buffers.
  const segments: ArrayBuffer[] = [];
  let fallbackModel = "eleven_multilingual_v2";
  for (const turn of validTurns) {
    const result = await synthesizeSpeech({
      text: turn.text.trim(),
      voiceId: turn.voiceId.trim() || DEFAULT_HOST_VOICE_ID,
      mode: "expressive",
    });
    segments.push(result.audioBuffer);
    fallbackModel = result.modelUsed;
  }

  return {
    audioBuffer: concatAudioBuffers(segments),
    contentType: "audio/mpeg",
    modelUsed: `${fallbackModel} (multi-turn)`,
  };
}

export async function transcribeAudio(options: {
  file: Blob;
  fileName: string;
  languageCode?: string;
}): Promise<{
  text: string;
  languageCode: string | null;
  modelUsed: string;
}> {
  const apiKey = getApiKey();
  let lastError = "Unable to transcribe audio with ElevenLabs.";

  for (let i = 0; i < STT_MODELS.length; i++) {
    const modelId = STT_MODELS[i];
    const formData = new FormData();
    formData.append("file", options.file, options.fileName);
    formData.append("model_id", modelId);

    if (options.languageCode && options.languageCode !== "auto") {
      formData.append("language_code", options.languageCode);
    }

    const response = await fetch(`${ELEVENLABS_BASE_URL}/speech-to-text`, {
      method: "POST",
      headers: {
        "xi-api-key": apiKey,
      },
      body: formData,
    });

    if (response.ok) {
      const data = (await response.json()) as {
        text?: string;
        language_code?: string;
      };
      return {
        text: (data.text || "").trim(),
        languageCode: data.language_code || options.languageCode || null,
        modelUsed: modelId,
      };
    }

    const errText = await readErrorBody(response);
    lastError = `ElevenLabs STT error (${response.status}): ${errText.slice(0, 300)}`;

    const hasFallback = i < STT_MODELS.length - 1;
    if (!hasFallback || !isModelFallbackError(response.status, errText)) {
      throw new Error(lastError);
    }
  }

  throw new Error(lastError);
}

export async function createRealtimeScribeToken(): Promise<{ token: string }> {
  const apiKey = getApiKey();
  const response = await fetch(
    `${ELEVENLABS_BASE_URL}/single-use-token/realtime_scribe`,
    {
      method: "POST",
      headers: {
        "xi-api-key": apiKey,
      },
    },
  );

  if (!response.ok) {
    const errText = await readErrorBody(response);
    throw new Error(
      `ElevenLabs realtime token error (${response.status}): ${errText.slice(0, 300)}`,
    );
  }

  const data = (await response.json()) as { token?: string };
  if (!data.token) {
    throw new Error("ElevenLabs did not return a single-use Scribe token.");
  }

  return { token: data.token };
}

export async function generateSoundEffect(options: {
  prompt: string;
  durationSeconds?: number;
}): Promise<{
  audioBuffer: ArrayBuffer;
  contentType: string;
}> {
  const apiKey = getApiKey();
  const durationSeconds = Math.min(
    22,
    Math.max(3, Math.round(options.durationSeconds ?? 12)),
  );

  const response = await fetch(`${ELEVENLABS_BASE_URL}/sound-generation`, {
    method: "POST",
    headers: {
      "xi-api-key": apiKey,
      "Content-Type": "application/json",
      Accept: "audio/mpeg",
    },
    body: JSON.stringify({
      text: options.prompt,
      duration_seconds: durationSeconds,
      prompt_influence: 0.45,
    }),
  });

  if (!response.ok) {
    const errText = await readErrorBody(response);
    throw new Error(
      `ElevenLabs sound generation error (${response.status}): ${errText.slice(0, 300)}`,
    );
  }

  return {
    audioBuffer: await response.arrayBuffer(),
    contentType: response.headers.get("content-type") || "audio/mpeg",
  };
}

export async function createDubbingJob(options: {
  file: Blob;
  fileName: string;
  sourceLang?: string;
  targetLang: string;
}): Promise<{
  dubbingId: string;
  expectedDurationSec: number | null;
}> {
  const apiKey = getApiKey();
  const formData = new FormData();
  formData.append("file", options.file, options.fileName);
  formData.append("target_lang", options.targetLang);

  if (options.sourceLang && options.sourceLang !== "auto") {
    formData.append("source_lang", options.sourceLang);
  }

  const response = await fetch(`${ELEVENLABS_BASE_URL}/dubbing`, {
    method: "POST",
    headers: {
      "xi-api-key": apiKey,
    },
    body: formData,
  });

  if (!response.ok) {
    const errText = await readErrorBody(response);
    throw new Error(
      `ElevenLabs dubbing create error (${response.status}): ${errText.slice(0, 300)}`,
    );
  }

  const data = (await response.json()) as {
    dubbing_id?: string;
    expected_duration_sec?: number;
  };

  if (!data.dubbing_id) {
    throw new Error("ElevenLabs did not return a dubbing_id.");
  }

  return {
    dubbingId: data.dubbing_id,
    expectedDurationSec:
      typeof data.expected_duration_sec === "number"
        ? data.expected_duration_sec
        : null,
  };
}

export async function getDubbingStatus(
  dubbingId: string,
): Promise<DubbingStatusResult> {
  const apiKey = getApiKey();
  const response = await fetch(
    `${ELEVENLABS_BASE_URL}/dubbing/${encodeURIComponent(dubbingId)}`,
    {
      method: "GET",
      headers: {
        "xi-api-key": apiKey,
      },
      cache: "no-store",
    },
  );

  if (!response.ok) {
    const errText = await readErrorBody(response);
    throw new Error(
      `ElevenLabs dubbing status error (${response.status}): ${errText.slice(0, 300)}`,
    );
  }

  const data = (await response.json()) as {
    dubbing_id?: string;
    status?: string;
    target_languages?: string[];
    error?: string | null;
  };

  return {
    dubbingId: data.dubbing_id || dubbingId,
    status: data.status || "dubbing",
    targetLanguages: Array.isArray(data.target_languages)
      ? data.target_languages
      : [],
    error: data.error || null,
  };
}

export async function getDubbedAudio(
  dubbingId: string,
  languageCode: string,
): Promise<{
  audioBuffer: ArrayBuffer;
  contentType: string;
}> {
  const apiKey = getApiKey();
  const response = await fetch(
    `${ELEVENLABS_BASE_URL}/dubbing/${encodeURIComponent(dubbingId)}/audio/${encodeURIComponent(languageCode)}`,
    {
      method: "GET",
      headers: {
        "xi-api-key": apiKey,
      },
      cache: "no-store",
    },
  );

  if (!response.ok) {
    const errText = await readErrorBody(response);
    throw new Error(
      `ElevenLabs dubbed audio error (${response.status}): ${errText.slice(0, 300)}`,
    );
  }

  return {
    audioBuffer: await response.arrayBuffer(),
    contentType: response.headers.get("content-type") || "audio/mpeg",
  };
}

export async function listVoices(): Promise<VoiceSummary[]> {
  const apiKey = getApiKey();
  const response = await fetch(`${ELEVENLABS_BASE_URL}/voices`, {
    method: "GET",
    headers: {
      "xi-api-key": apiKey,
    },
    next: { revalidate: 300 },
  });

  if (!response.ok) {
    const errText = await readErrorBody(response);
    throw new Error(
      `ElevenLabs voices error (${response.status}): ${errText.slice(0, 300)}`,
    );
  }

  const data = (await response.json()) as {
    voices?: Array<{
      voice_id: string;
      name: string;
      category?: string;
      preview_url?: string;
      labels?: Record<string, string>;
    }>;
  };

  return (data.voices || []).slice(0, 24).map((voice) => ({
    voiceId: voice.voice_id,
    name: voice.name,
    category: voice.category || "premade",
    accent: voice.labels?.accent || voice.labels?.language || "multilingual",
    previewUrl: voice.preview_url || null,
  }));
}
