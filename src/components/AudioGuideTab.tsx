"use client";

import { useEffect, useRef, useState } from "react";
import {
  Download,
  ImagePlus,
  Loader2,
  MapPin,
  Pause,
  Play,
  QrCode,
  Sparkles,
  Volume2,
  Waves,
  X,
} from "lucide-react";
import { formatSeconds } from "@/lib/audio";
import {
  AnilWovenDivider,
  BrandMark,
  TopographicBackdrop,
} from "@/components/BrandMark";
import {
  EL_SALVADOR_PRESETS,
  SUPPORTED_LANGUAGES,
  getLanguageByCode,
} from "@/lib/presets";
import type { ScriptTurn } from "@/lib/translate";

interface AudioGuideTabProps {
  llmProvider: string;
}

interface GeneratedGuide {
  title: string;
  targetLang: string;
  format: "narration" | "dialogue";
  summary: string;
  narration: string;
  turns: ScriptTurn[];
  voiceUrl: string;
  voiceModel: string;
  soundscapeUrl: string | null;
  soundscapeWarning: string | null;
  usedVision: boolean;
  provider: string;
}

export function AudioGuideTab({ llmProvider }: AudioGuideTabProps) {
  const [selectedPresetId, setSelectedPresetId] = useState<string>(
    EL_SALVADOR_PRESETS[0].id,
  );
  const [title, setTitle] = useState(EL_SALVADOR_PRESETS[0].title);
  const [rawContent, setRawContent] = useState(EL_SALVADOR_PRESETS[0].content);
  const [targetLang, setTargetLang] = useState("en");
  const [format, setFormat] = useState<"narration" | "dialogue">("dialogue");
  const [includeSoundscape, setIncludeSoundscape] = useState(true);
  const [soundscapePrompt, setSoundscapePrompt] = useState(
    EL_SALVADOR_PRESETS[0].soundscapePrompt,
  );

  const [imagePreviewUrl, setImagePreviewUrl] = useState<string | null>(null);
  const [imageBase64, setImageBase64] = useState<string | null>(null);
  const [imageMimeType, setImageMimeType] = useState<string | null>(null);

  const [isGenerating, setIsGenerating] = useState(false);
  const [progressLabel, setProgressLabel] = useState("");
  const [errorMsg, setErrorMsg] = useState<string | null>(null);
  const [guide, setGuide] = useState<GeneratedGuide | null>(null);

  const [isPlaying, setIsPlaying] = useState(false);
  const [currentTime, setCurrentTime] = useState(0);
  const [duration, setDuration] = useState(0);
  const [voiceVolume, setVoiceVolume] = useState(1);
  const [ambientVolume, setAmbientVolume] = useState(0.28);

  const voiceAudioRef = useRef<HTMLAudioElement | null>(null);
  const ambientAudioRef = useRef<HTMLAudioElement | null>(null);
  const generatedUrlsRef = useRef<string[]>([]);

  useEffect(() => {
    return () => {
      voiceAudioRef.current?.pause();
      ambientAudioRef.current?.pause();
      generatedUrlsRef.current.forEach((url) => URL.revokeObjectURL(url));
    };
  }, []);

  useEffect(() => {
    if (voiceAudioRef.current) {
      voiceAudioRef.current.volume = voiceVolume;
    }
  }, [voiceVolume]);

  useEffect(() => {
    if (ambientAudioRef.current) {
      ambientAudioRef.current.volume = ambientVolume;
    }
  }, [ambientVolume]);

  function applyPreset(presetId: string) {
    const preset = EL_SALVADOR_PRESETS.find((p) => p.id === presetId);
    if (!preset) return;
    setSelectedPresetId(preset.id);
    setTitle(preset.title);
    setRawContent(preset.content);
    setSoundscapePrompt(preset.soundscapePrompt);
  }

  function handleImageSelect(file: File | null) {
    if (!file) return;
    const reader = new FileReader();
    reader.onload = () => {
      const dataUrl = typeof reader.result === "string" ? reader.result : "";
      if (!dataUrl) return;
      const [header, base64Part] = dataUrl.split(",");
      const mimeMatch = header?.match(/data:(.*?);base64/);
      setImagePreviewUrl(dataUrl);
      setImageBase64(base64Part || null);
      setImageMimeType(mimeMatch?.[1] || file.type || "image/jpeg");
    };
    reader.readAsDataURL(file);
  }

  function clearImage() {
    setImagePreviewUrl(null);
    setImageBase64(null);
    setImageMimeType(null);
  }

  function stopMixedPlayback() {
    voiceAudioRef.current?.pause();
    ambientAudioRef.current?.pause();
    setIsPlaying(false);
  }

  function toggleMixedPlayback() {
    const voice = voiceAudioRef.current;
    const ambient = ambientAudioRef.current;
    if (!voice) return;

    if (isPlaying) {
      stopMixedPlayback();
      return;
    }

    const startingFresh = voice.currentTime === 0 || voice.ended;
    if (voice.ended) {
      voice.currentTime = 0;
    }
    voice.volume = voiceVolume;
    if (ambient) {
      ambient.volume = ambientVolume;
      ambient.loop = true;
      if (startingFresh) {
        ambient.currentTime = 0;
      }
      ambient.play().catch(() => {});
    }

    voice
      .play()
      .then(() => setIsPlaying(true))
      .catch(() => setIsPlaying(false));
  }

  function handleSeek(nextTime: number) {
    const voice = voiceAudioRef.current;
    if (!voice || !Number.isFinite(nextTime)) return;
    voice.currentTime = Math.max(0, Math.min(duration || nextTime, nextTime));
    setCurrentTime(voice.currentTime);
  }

  async function handleGenerate() {
    if (!title.trim() && !rawContent.trim() && !imageBase64) {
      setErrorMsg("Escribe el nombre del negocio, el menú o sube una foto.");
      return;
    }

    stopMixedPlayback();
    setErrorMsg(null);
    setIsGenerating(true);

    try {
      setProgressLabel("Preparando guión multilingüe...");
      const scriptRes = await fetch("/api/guide-script", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          title,
          rawContent,
          targetLang,
          format,
          imageBase64: imageBase64 || undefined,
          imageMimeType: imageMimeType || undefined,
        }),
      });
      const scriptData = (await scriptRes.json()) as {
        summary?: string;
        narration?: string;
        turns?: ScriptTurn[];
        provider?: string;
        usedVision?: boolean;
        error?: string;
      };
      if (!scriptRes.ok || !scriptData.narration) {
        throw new Error(scriptData.error || "No se pudo crear el guión.");
      }

      setProgressLabel(
        includeSoundscape
          ? "Generando voz expresiva y ambiente sonoro..."
          : "Generando voz expresiva con Eleven v4...",
      );

      const voicePromise =
        format === "dialogue"
          ? fetch("/api/dialogue", {
              method: "POST",
              headers: { "Content-Type": "application/json" },
              body: JSON.stringify({ turns: scriptData.turns || [] }),
            })
          : fetch("/api/tts", {
              method: "POST",
              headers: { "Content-Type": "application/json" },
              body: JSON.stringify({
                text: scriptData.narration,
                mode: "expressive",
                languageCode: targetLang,
              }),
            });

      const soundscapePromise =
        includeSoundscape && soundscapePrompt.trim()
          ? fetch("/api/soundscape", {
              method: "POST",
              headers: { "Content-Type": "application/json" },
              body: JSON.stringify({
                prompt: soundscapePrompt.trim(),
                durationSeconds: 14,
              }),
            }).catch(() => null)
          : Promise.resolve(null);

      const [voiceRes, soundRes] = await Promise.all([
        voicePromise,
        soundscapePromise,
      ]);

      if (!voiceRes.ok) {
        const errData = (await voiceRes.json().catch(() => ({}))) as {
          error?: string;
        };
        throw new Error(errData.error || "Error al generar el audio de voz.");
      }

      const voiceModel = voiceRes.headers.get("X-Model-Used") || "eleven_v4";
      const voiceBlob = await voiceRes.blob();
      const voiceUrl = URL.createObjectURL(voiceBlob);
      generatedUrlsRef.current.push(voiceUrl);

      let soundscapeUrl: string | null = null;
      let soundscapeWarning: string | null = null;
      if (includeSoundscape && soundscapePrompt.trim()) {
        if (soundRes && soundRes.ok) {
          const sfxBlob = await soundRes.blob();
          soundscapeUrl = URL.createObjectURL(sfxBlob);
          generatedUrlsRef.current.push(soundscapeUrl);
        } else {
          soundscapeWarning =
            "El audio de voz se generó correctamente, pero el paisaje sonoro no estuvo disponible en este intento.";
        }
      }

      setCurrentTime(0);
      setDuration(0);
      setGuide({
        title: title.trim() || "Experiencia en El Salvador",
        targetLang,
        format,
        summary: scriptData.summary || "",
        narration: scriptData.narration,
        turns: scriptData.turns || [],
        voiceUrl,
        voiceModel,
        soundscapeUrl,
        soundscapeWarning,
        usedVision: Boolean(scriptData.usedVision),
        provider: scriptData.provider || "builtin",
      });
    } catch (error) {
      setErrorMsg(
        error instanceof Error
          ? error.message
          : "Ocurrió un error al generar la audio-guía.",
      );
    } finally {
      setIsGenerating(false);
      setProgressLabel("");
    }
  }

  const hasVision = llmProvider === "openai" || llmProvider === "gemini";

  return (
    <div className="space-y-6">
      {/* Presets Grid */}
      <div>
        <div className="mb-3 flex items-center justify-between">
          <h2 className="text-xs font-semibold uppercase tracking-wider text-[#64748B]">
            Presets de El Salvador (1 clic para probar)
          </h2>
        </div>
        <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
          {EL_SALVADOR_PRESETS.map((preset) => {
            const active = selectedPresetId === preset.id;
            return (
              <button
                key={preset.id}
                type="button"
                onClick={() => applyPreset(preset.id)}
                className={`relative flex h-full w-full flex-col items-start justify-start overflow-hidden rounded-2xl border p-4 pt-5 text-left transition ${
                  active
                    ? "border-[#1D3B7A] bg-white shadow-md shadow-[#122347]/10 ring-1 ring-[#1D3B7A]/25"
                    : "border-[#E5DACB] bg-white/85 hover:-translate-y-0.5 hover:border-[#CBBDA7] hover:bg-white hover:shadow-sm"
                }`}
              >
                <span
                  className="absolute inset-x-0 top-0 h-1.5"
                  style={{ backgroundColor: preset.accentColor }}
                  aria-hidden="true"
                />
                <div className="mb-2 flex items-center justify-between gap-2">
                  <span
                    className="rounded-full px-2 py-0.5 text-[10px] font-semibold"
                    style={{
                      backgroundColor: `${preset.accentColor}1A`,
                      color: preset.accentColor,
                    }}
                  >
                    {preset.category}
                  </span>
                </div>
                <p className="font-display text-base font-semibold text-[#122347]">
                  {preset.title}
                </p>
                <p className="mt-1 inline-flex items-center gap-1 text-xs text-[#64748B]">
                  <MapPin className="h-3 w-3" />
                  {preset.location}
                </p>
              </button>
            );
          })}
        </div>
      </div>

      {/* Studio Form */}
      <div className="grid gap-6 lg:grid-cols-[1.2fr_0.8fr]">
        <section className="space-y-4 rounded-3xl border border-[#E5DACB] bg-white p-6 shadow-sm">
          <div>
            <label className="mb-1.5 block text-xs font-semibold uppercase tracking-wider text-[#64748B]">
              Nombre del negocio o lugar
            </label>
            <input
              type="text"
              value={title}
              onChange={(e) => setTitle(e.target.value)}
              placeholder="Ej. Pupusería La Ceiba"
              className="w-full rounded-xl border border-[#D9CCB9] bg-[#FAF6EE] px-4 py-2.5 text-sm font-medium text-[#111827] outline-none transition focus:border-[#1D3B7A] focus:bg-white"
            />
          </div>

          <div>
            <label className="mb-1.5 block text-xs font-semibold uppercase tracking-wider text-[#64748B]">
              Menú, historia o itinerario (en español)
            </label>
            <textarea
              rows={5}
              value={rawContent}
              onChange={(e) => setRawContent(e.target.value)}
              placeholder="Pega platillos, precios, horarios o qué hace especial a tu negocio..."
              className="w-full rounded-xl border border-[#D9CCB9] bg-[#FAF6EE] px-4 py-3 text-sm text-[#111827] outline-none transition focus:border-[#1D3B7A] focus:bg-white"
            />
          </div>

          {/* Optional Menu Photo Upload */}
          <div className="rounded-2xl border border-dashed border-[#D9CCB9] bg-[#FAF6EE] p-4">
            <div className="flex flex-wrap items-center justify-between gap-3">
              <div className="flex items-center gap-3">
                <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-white text-[#0D9488] shadow-sm ring-1 ring-[#E5DACB]">
                  <ImagePlus className="h-5 w-5" />
                </div>
                <div>
                  <p className="text-sm font-semibold text-[#122347]">
                    Foto del menú o folleto (opcional)
                  </p>
                  <p className="text-xs text-[#64748B]">
                    {hasVision
                      ? "Lectura visual activa: extraerá platillos y detalles de la imagen."
                      : "Agrega OPENAI_API_KEY o GEMINI_API_KEY para lectura automática de fotos; mientras tanto usamos el texto."}
                  </p>
                </div>
              </div>
              <label className="cursor-pointer rounded-xl bg-white px-3.5 py-2 text-xs font-semibold text-[#122347] ring-1 ring-[#D9CCB9] transition hover:bg-[#F2EAE0]">
                Subir imagen
                <input
                  type="file"
                  accept="image/*"
                  className="hidden"
                  onChange={(e) =>
                    handleImageSelect(e.target.files?.[0] || null)
                  }
                />
              </label>
            </div>

            {imagePreviewUrl && (
              <div className="mt-3 flex items-center gap-3 rounded-xl bg-white p-2 ring-1 ring-[#E5DACB]">
                <img
                  src={imagePreviewUrl}
                  alt="Vista previa del menú"
                  className="h-14 w-14 rounded-lg object-cover"
                />
                <span className="flex-1 text-xs font-medium text-[#334155]">
                  Imagen lista para acompañar tu guía
                </span>
                <button
                  type="button"
                  onClick={clearImage}
                  className="rounded-lg p-1.5 text-[#64748B] hover:bg-[#FAF6EE] hover:text-[#122347]"
                  aria-label="Quitar imagen"
                >
                  <X className="h-4 w-4" />
                </button>
              </div>
            )}
          </div>
        </section>

        {/* Format & Soundscape Options */}
        <section className="flex flex-col justify-between space-y-5 rounded-3xl border border-[#E5DACB] bg-white p-6 shadow-sm">
          <div className="space-y-5">
            <div>
              <label className="mb-1.5 block text-xs font-semibold uppercase tracking-wider text-[#64748B]">
                Idioma de la audio-guía
              </label>
              <select
                value={targetLang}
                onChange={(e) => setTargetLang(e.target.value)}
                className="w-full rounded-xl border border-[#D9CCB9] bg-[#FAF6EE] px-3.5 py-2.5 text-sm font-semibold text-[#122347] outline-none transition focus:border-[#1D3B7A] focus:bg-white"
              >
                {SUPPORTED_LANGUAGES.map((lang) => (
                  <option key={lang.code} value={lang.code}>
                    {lang.flag} {lang.label} ({lang.nativeLabel})
                  </option>
                ))}
              </select>
            </div>

            <div>
              <p className="mb-2 text-xs font-semibold uppercase tracking-wider text-[#64748B]">
                Formato de voz
              </p>
              <div className="grid grid-cols-1 gap-2.5">
                <button
                  type="button"
                  onClick={() => setFormat("dialogue")}
                  className={`rounded-2xl border p-3.5 text-left transition ${
                    format === "dialogue"
                      ? "border-[#1D3B7A] bg-[#EBF0FA]/70 ring-1 ring-[#1D3B7A]/25"
                      : "border-[#E5DACB] bg-[#FAF6EE] hover:bg-white"
                  }`}
                >
                  <p className="text-sm font-semibold text-[#122347]">
                    Diálogo 2 Voces
                  </p>
                  <p className="mt-0.5 text-xs text-[#64748B]">
                    Conversación dinámica anfitrión + visitante (Eleven v4 Text-to-Dialogue)
                  </p>
                </button>

                <button
                  type="button"
                  onClick={() => setFormat("narration")}
                  className={`rounded-2xl border p-3.5 text-left transition ${
                    format === "narration"
                      ? "border-[#1D3B7A] bg-[#EBF0FA]/70 ring-1 ring-[#1D3B7A]/25"
                      : "border-[#E5DACB] bg-[#FAF6EE] hover:bg-white"
                  }`}
                >
                  <p className="text-sm font-semibold text-[#122347]">
                    Narración Expresiva
                  </p>
                  <p className="mt-0.5 text-xs text-[#64748B]">
                    Relato cálido estilo audio-guía de museo o terraza (Eleven v4)
                  </p>
                </button>
              </div>
            </div>

            <div className="space-y-2.5 rounded-2xl border border-[#E5DACB] bg-[#FAF6EE] p-4">
              <label className="flex cursor-pointer items-center justify-between">
                <span className="inline-flex items-center gap-2 text-sm font-semibold text-[#122347]">
                  <Waves className="h-4 w-4 text-[#0D9488]" />
                  Incluir paisaje sonoro
                </span>
                <input
                  type="checkbox"
                  checked={includeSoundscape}
                  onChange={(e) => setIncludeSoundscape(e.target.checked)}
                  className="h-4 w-4 accent-[#1D3B7A]"
                />
              </label>
              {includeSoundscape && (
                <textarea
                  rows={2}
                  value={soundscapePrompt}
                  onChange={(e) => setSoundscapePrompt(e.target.value)}
                  placeholder="Describe el sonido ambiente (ej. olas del Pacífico, plática de terraza, pájaros de montaña)..."
                  className="w-full rounded-xl border border-[#D9CCB9] bg-white px-3 py-2 text-xs text-[#334155] outline-none focus:border-[#1D3B7A]"
                />
              )}
            </div>
          </div>

          <button
            type="button"
            onClick={() => void handleGenerate()}
            disabled={isGenerating}
            className="flex w-full items-center justify-center gap-2 rounded-2xl bg-[#122347] px-5 py-4 text-base font-semibold text-[#FAF6EE] shadow-md shadow-[#122347]/20 transition hover:bg-[#1D3B7A] disabled:opacity-60"
          >
            {isGenerating ? (
              <>
                <Loader2 className="h-5 w-5 animate-spin" />
                <span>{progressLabel}</span>
              </>
            ) : (
              <>
                <Sparkles className="h-5 w-5" />
                <span>Generar Audio-Guía</span>
              </>
            )}
          </button>
        </section>
      </div>

      {errorMsg && (
        <div className="rounded-xl border border-red-200 bg-red-50 px-4 py-3 text-sm text-red-700">
          {errorMsg}
        </div>
      )}

      {/* Result Studio Card */}
      {guide && (
        <section className="grid gap-6 rounded-3xl border border-[#E5DACB] bg-white p-6 shadow-sm lg:grid-cols-[1.35fr_0.65fr]">
          <div className="space-y-5">
            <div className="flex flex-wrap items-center justify-between gap-3">
              <div>
                <div className="flex flex-wrap items-center gap-2">
                  <span className="rounded-full bg-[#0D9488]/10 px-2.5 py-0.5 text-xs font-semibold text-[#0F766E]">
                    {getLanguageByCode(guide.targetLang).flag}{" "}
                    {getLanguageByCode(guide.targetLang).label}
                  </span>
                  <span className="rounded-md bg-[#FAF6EE] px-2 py-0.5 font-mono text-[11px] text-[#475569] ring-1 ring-[#E5DACB]">
                    {guide.voiceModel}
                  </span>
                  {guide.soundscapeUrl && (
                    <span className="rounded-md bg-[#D95338]/10 px-2 py-0.5 font-mono text-[11px] text-[#B43D25]">
                      + Sound Effects
                    </span>
                  )}
                </div>
                <h3 className="mt-2 font-display text-2xl font-semibold text-[#122347]">
                  {guide.title}
                </h3>
              </div>

              <a
                href={guide.voiceUrl}
                download={`vozlocal-${guide.targetLang}.mp3`}
                className="inline-flex items-center gap-1.5 rounded-xl border border-[#D9CCB9] bg-white px-3.5 py-2 text-xs font-semibold text-[#122347] transition hover:bg-[#FAF6EE]"
              >
                <Download className="h-4 w-4" />
                Descargar MP3
              </a>
            </div>

            {/* Dual-Track Mixer Console */}
            <div className="relative overflow-hidden rounded-2xl bg-gradient-to-br from-[#122347] via-[#152B56] to-[#0F172A] p-5 text-white shadow-lg shadow-[#122347]/20">
              <TopographicBackdrop className="absolute inset-0 h-full w-full text-white opacity-[0.06]" />
              <audio
                ref={voiceAudioRef}
                src={guide.voiceUrl}
                onTimeUpdate={(e) => setCurrentTime(e.currentTarget.currentTime)}
                onLoadedMetadata={(e) => setDuration(e.currentTarget.duration || 0)}
                onEnded={() => {
                  ambientAudioRef.current?.pause();
                  setIsPlaying(false);
                }}
              />
              {guide.soundscapeUrl && (
                <audio ref={ambientAudioRef} src={guide.soundscapeUrl} loop />
              )}

              <div className="relative flex items-center gap-4">
                <button
                  type="button"
                  onClick={toggleMixedPlayback}
                  className="flex h-12 w-12 shrink-0 items-center justify-center rounded-full bg-[#14B8A6] text-[#122347] shadow-md shadow-[#14B8A6]/30 transition hover:bg-[#2DD4BF]"
                  aria-label={isPlaying ? "Pausar" : "Reproducir mezcla"}
                >
                  {isPlaying ? (
                    <Pause className="h-5 w-5 fill-current" />
                  ) : (
                    <Play className="ml-0.5 h-5 w-5 fill-current" />
                  )}
                </button>

                <div className="flex-1 space-y-1.5">
                  <div className="flex items-center justify-between text-xs text-slate-200">
                    <span className="inline-flex items-center gap-2 font-medium">
                      {isPlaying ? (
                        <>
                          <span className="flex h-3.5 items-end gap-0.5">
                            {[1, 2, 3, 4, 5].map((n) => (
                              <span
                                key={n}
                                className="eq-bar w-0.5 rounded-full bg-[#14B8A6]"
                                style={{ height: `${5 + (n % 3) * 4}px` }}
                              />
                            ))}
                          </span>
                          Reproduciendo mezcla...
                        </>
                      ) : (
                        "Consola lista · Voz + ambiente"
                      )}
                    </span>
                    <span className="font-mono text-[11px]">
                      {formatSeconds(currentTime)} / {formatSeconds(duration)}
                    </span>
                  </div>
                  <input
                    type="range"
                    min={0}
                    max={duration > 0 ? duration : 1}
                    step={0.1}
                    value={Math.min(currentTime, duration > 0 ? duration : 1)}
                    onChange={(e) => handleSeek(Number(e.target.value))}
                    disabled={duration <= 0}
                    aria-label="Posición de reproducción"
                    className="sv-slider w-full cursor-pointer"
                  />
                </div>
              </div>

              <div className="relative mt-4 grid gap-4 border-t border-white/10 pt-4 sm:grid-cols-2">
                <label className="flex items-center gap-3 text-xs text-slate-200">
                  <Volume2 className="h-4 w-4 text-[#14B8A6]" />
                  <span className="w-16 font-medium">Voz</span>
                  <input
                    type="range"
                    min={0}
                    max={1}
                    step={0.05}
                    value={voiceVolume}
                    onChange={(e) => setVoiceVolume(Number(e.target.value))}
                    className="sv-slider flex-1"
                  />
                </label>

                <label className="flex items-center gap-3 text-xs text-slate-200">
                  <Waves className="h-4 w-4 text-[#D95338]" />
                  <span className="w-16 font-medium">Ambiente</span>
                  <input
                    type="range"
                    min={0}
                    max={1}
                    step={0.05}
                    value={ambientVolume}
                    disabled={!guide.soundscapeUrl}
                    onChange={(e) => setAmbientVolume(Number(e.target.value))}
                    className="sv-slider sv-slider-sunset flex-1"
                  />
                </label>
              </div>
            </div>

            {guide.soundscapeWarning && (
              <p className="rounded-xl border border-[#B8732A]/30 bg-[#B8732A]/10 px-3.5 py-2.5 text-xs text-[#78350F]">
                {guide.soundscapeWarning}
              </p>
            )}

            {/* Transcript */}
            <div className="space-y-2.5">
              <p className="text-xs font-semibold uppercase tracking-wider text-[#64748B]">
                Guión generado
              </p>
              {guide.format === "dialogue" ? (
                <div className="space-y-2">
                  {guide.turns.map((turn, idx) => (
                    <div
                      key={`${turn.speaker}-${idx}`}
                      className={`rounded-2xl px-4 py-3 text-sm ${
                        turn.speaker === "host"
                          ? "border border-[#1D3B7A]/20 bg-[#EBF0FA]/55"
                          : "border border-[#D95338]/20 bg-[#D95338]/[0.05]"
                      }`}
                    >
                      <span
                        className={`mb-1 block text-[11px] font-semibold uppercase tracking-wider ${
                          turn.speaker === "host"
                            ? "text-[#1D3B7A]"
                            : "text-[#B43D25]"
                        }`}
                      >
                        {turn.speaker === "host" ? "Anfitrión" : "Visitante"}
                      </span>
                      <p className="text-[#111827]">{turn.text}</p>
                    </div>
                  ))}
                </div>
              ) : (
                <div className="rounded-2xl border border-[#E5DACB] bg-[#FAF6EE] p-4 text-sm leading-relaxed text-[#111827]">
                  {guide.narration}
                </div>
              )}
            </div>
          </div>

          {/* Table Tent QR Preview Card */}
          <aside className="flex flex-col items-center justify-center rounded-3xl border border-[#E5DACB] bg-[#F2EAE0]/65 p-6 text-center">
            <div className="w-full max-w-[270px] overflow-hidden rounded-[26px] border border-[#D9CCB9] bg-white shadow-xl shadow-[#122347]/10">
              <AnilWovenDivider className="h-1.5 w-full" />
              <div className="p-5">
                <div className="mb-3 flex items-center justify-between">
                  <BrandMark className="h-7 w-7" />
                  <span className="inline-flex items-center gap-1 rounded-full bg-[#EBF0FA] px-2.5 py-1 text-[10px] font-semibold text-[#1D3B7A]">
                    <QrCode className="h-3 w-3" />
                    QR de mesa
                  </span>
                </div>
                <p className="font-display text-lg font-semibold text-[#122347]">
                  {guide.title}
                </p>
                <p className="mt-1.5 text-xs leading-relaxed text-[#64748B]">
                  {guide.summary}
                </p>

                <div className="my-4 flex justify-center">
                  <div className="grid grid-cols-5 gap-1 rounded-2xl border border-[#E5DACB] bg-[#FAF6EE] p-3">
                    {[
                      1, 1, 1, 0, 1,
                      1, 0, 1, 1, 0,
                      1, 1, 0, 1, 1,
                      0, 1, 1, 0, 1,
                      1, 0, 1, 1, 1,
                    ].map((filled, idx) => (
                      <span
                        key={idx}
                        className={`h-3 w-3 rounded-[2px] ${
                          filled ? "bg-[#122347]" : "bg-transparent"
                        }`}
                      />
                    ))}
                  </div>
                </div>

                <p className="text-[11px] font-medium text-[#475569]">
                  Escanea y escucha en{" "}
                  <strong className="text-[#122347]">
                    {getLanguageByCode(guide.targetLang).nativeLabel}
                  </strong>
                </p>
              </div>
            </div>
          </aside>
        </section>
      )}
    </div>
  );
}
