"use client";

import { useEffect, useRef, useState } from "react";
import {
  CheckCircle2,
  Download,
  Film,
  Loader2,
  Mic,
  Square,
  Upload,
} from "lucide-react";
import { formatSeconds, pickSupportedRecordingFormat } from "@/lib/audio";
import {
  SUPPORTED_LANGUAGES,
  VISITOR_LANGUAGES,
  getLanguageByCode,
} from "@/lib/presets";

type InputMode = "record" | "upload";
type DubStage = "idle" | "uploading" | "dubbing" | "ready" | "error";

export function ReelDubbingTab() {
  const [inputMode, setInputMode] = useState<InputMode>("record");
  const [sourceLang, setSourceLang] = useState("es");
  const [targetLang, setTargetLang] = useState("en");

  const [isRecording, setIsRecording] = useState(false);
  const [recordingSeconds, setRecordingSeconds] = useState(0);
  const [selectedFile, setSelectedFile] = useState<File | null>(null);
  const [originalPreviewUrl, setOriginalPreviewUrl] = useState<string | null>(
    null,
  );

  const [stage, setStage] = useState<DubStage>("idle");
  const [statusText, setStatusText] = useState("");
  const [dubbingId, setDubbingId] = useState<string | null>(null);
  const [dubbedAudioUrl, setDubbedAudioUrl] = useState<string | null>(null);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);

  const mediaRecorderRef = useRef<MediaRecorder | null>(null);
  const streamRef = useRef<MediaStream | null>(null);
  const chunksRef = useRef<Blob[]>([]);
  const timerRef = useRef<ReturnType<typeof setInterval> | null>(null);
  const pollTimeoutRef = useRef<ReturnType<typeof setTimeout> | null>(null);
  const pollSessionRef = useRef(0);
  const isMountedRef = useRef(true);
  const objectUrlsRef = useRef<string[]>([]);

  useEffect(() => {
    isMountedRef.current = true;
    return () => {
      isMountedRef.current = false;
      pollSessionRef.current += 1;
      if (timerRef.current) clearInterval(timerRef.current);
      if (pollTimeoutRef.current) clearTimeout(pollTimeoutRef.current);
      if (streamRef.current) {
        streamRef.current.getTracks().forEach((t) => t.stop());
      }
      objectUrlsRef.current.forEach((url) => URL.revokeObjectURL(url));
    };
  }, []);

  function stopPolling() {
    pollSessionRef.current += 1;
    if (pollTimeoutRef.current) {
      clearTimeout(pollTimeoutRef.current);
      pollTimeoutRef.current = null;
    }
  }

  function registerFile(file: File) {
    const MAX_CLIP_BYTES = 4.5 * 1024 * 1024;
    if (file.size > MAX_CLIP_BYTES) {
      setErrorMsg(
        "El archivo supera el límite de 4.5 MB. Sube un clip más corto (5 a 25 segundos).",
      );
      return;
    }

    stopPolling();
    setSelectedFile(file);
    setDubbedAudioUrl(null);
    setDubbingId(null);
    setStage("idle");
    setErrorMsg(null);

    const url = URL.createObjectURL(file);
    objectUrlsRef.current.push(url);
    setOriginalPreviewUrl(url);
  }

  async function toggleRecording() {
    if (isRecording) {
      mediaRecorderRef.current?.stop();
      return;
    }

    setErrorMsg(null);
    try {
      if (!navigator.mediaDevices?.getUserMedia) {
        throw new Error(
          "Tu navegador no permite grabar audio. Usa la opción de subir archivo.",
        );
      }

      const stream = await navigator.mediaDevices.getUserMedia({ audio: true });
      streamRef.current = stream;

      const format = pickSupportedRecordingFormat();
      const recorder = format.mimeType
        ? new MediaRecorder(stream, { mimeType: format.mimeType })
        : new MediaRecorder(stream);

      chunksRef.current = [];
      mediaRecorderRef.current = recorder;

      recorder.ondataavailable = (event) => {
        if (event.data.size > 0) chunksRef.current.push(event.data);
      };

      recorder.onstop = () => {
        if (timerRef.current) {
          clearInterval(timerRef.current);
          timerRef.current = null;
        }
        stream.getTracks().forEach((t) => t.stop());
        streamRef.current = null;
        setIsRecording(false);
        setRecordingSeconds(0);

        const blobType = recorder.mimeType || format.mimeType || "audio/webm";
        const recordedBlob = new Blob(chunksRef.current, { type: blobType });
        chunksRef.current = [];

        if (recordedBlob.size > 500) {
          const file = new File(
            [recordedBlob],
            `promo-vozlocal.${format.extension}`,
            { type: blobType },
          );
          registerFile(file);
        } else {
          setErrorMsg("El clip grabado fue muy corto. Intenta al menos 3 segundos.");
        }
      };

      recorder.start();
      setIsRecording(true);
      setRecordingSeconds(0);
      timerRef.current = setInterval(() => {
        setRecordingSeconds((prev) => prev + 1);
      }, 1000);
    } catch (error) {
      setErrorMsg(
        error instanceof Error
          ? error.message
          : "No se pudo acceder al micrófono.",
      );
      setIsRecording(false);
    }
  }

  const isSameLanguage = sourceLang !== "auto" && sourceLang === targetLang;

  async function startDubbing() {
    if (!selectedFile) {
      setErrorMsg("Graba una promo o sube un archivo de audio/video primero.");
      return;
    }
    if (isSameLanguage) {
      setErrorMsg("El idioma de destino debe ser distinto al idioma original.");
      return;
    }

    stopPolling();
    const sessionId = pollSessionRef.current;
    setErrorMsg(null);
    setDubbedAudioUrl(null);
    setStage("uploading");
    setStatusText("Subiendo clip a ElevenLabs Dubbing...");

    try {
      const formData = new FormData();
      formData.append("file", selectedFile, selectedFile.name);
      formData.append("sourceLang", sourceLang);
      formData.append("targetLang", targetLang);

      const res = await fetch("/api/dubbing", { method: "POST", body: formData });
      const data = (await res.json()) as {
        dubbingId?: string;
        expectedDurationSec?: number | null;
        error?: string;
      };

      if (!isMountedRef.current || pollSessionRef.current !== sessionId) return;

      if (!res.ok || !data.dubbingId) {
        throw new Error(data.error || "No se pudo iniciar el doblaje.");
      }

      const activeId = data.dubbingId;
      setDubbingId(activeId);
      setStage("dubbing");
      setStatusText("Conservando tu timbre de voz y traduciendo...");

      const MAX_POLL_ATTEMPTS = 60;
      let attempts = 0;

      const scheduleNext = () => {
        if (!isMountedRef.current || pollSessionRef.current !== sessionId) return;
        pollTimeoutRef.current = setTimeout(() => {
          void checkStatus();
        }, 3000);
      };

      const checkStatus = async () => {
        if (!isMountedRef.current || pollSessionRef.current !== sessionId) return;
        attempts += 1;
        if (attempts > MAX_POLL_ATTEMPTS) {
          stopPolling();
          setStage("error");
          setErrorMsg(
            "El doblaje está tardando más de lo esperado. Intenta de nuevo con un clip más corto.",
          );
          return;
        }

        try {
          const statusRes = await fetch(
            `/api/dubbing/${encodeURIComponent(activeId)}`,
            { cache: "no-store" },
          );
          const statusData = (await statusRes.json()) as {
            status?: string;
            error?: string | null;
          };

          if (!isMountedRef.current || pollSessionRef.current !== sessionId) return;

          if (!statusRes.ok) {
            throw new Error(
              statusData.error || "Error consultando el estado del doblaje.",
            );
          }

          if (statusData.status === "dubbed") {
            stopPolling();
            const audioUrl = `/api/dubbing/${encodeURIComponent(activeId)}/audio?lang=${encodeURIComponent(targetLang)}`;
            setDubbedAudioUrl(audioUrl);
            setStage("ready");
            setStatusText("¡Doblaje listo para compartir!");
            return;
          }

          if (statusData.status === "failed") {
            stopPolling();
            setStage("error");
            setErrorMsg(
              statusData.error ||
                "ElevenLabs no pudo completar el doblaje de este clip.",
            );
            return;
          }

          scheduleNext();
        } catch (err) {
          if (!isMountedRef.current || pollSessionRef.current !== sessionId) return;
          stopPolling();
          setStage("error");
          setErrorMsg(
            err instanceof Error
              ? err.message
              : "No se pudo verificar el estado del doblaje.",
          );
        }
      };

      scheduleNext();
    } catch (error) {
      if (!isMountedRef.current || pollSessionRef.current !== sessionId) return;
      setStage("error");
      setErrorMsg(
        error instanceof Error ? error.message : "Error al iniciar doblaje.",
      );
    }
  }

  const isVideoFile = selectedFile?.type.startsWith("video/") ?? false;
  const targetInfo = getLanguageByCode(targetLang);

  return (
    <div className="space-y-6">
      <div className="grid gap-6 lg:grid-cols-[1.15fr_0.85fr]">
        {/* Input Card */}
        <section className="relative space-y-5 overflow-hidden rounded-3xl border border-[#E5DACB] bg-white p-6 shadow-sm">
          <div
            className="absolute inset-x-0 top-0 h-1.5 bg-gradient-to-r from-[#122347] via-[#0D9488] to-[#D95338]"
            aria-hidden="true"
          />
          <div className="pt-1">
            <h2 className="font-display text-2xl font-semibold text-[#122347]">
              Doblaje de reels y promos
            </h2>
            <p className="mt-1 text-sm text-[#64748B]">
              Graba una invitación corta en español o sube un clip y dóblalo a otro idioma conservando la voz original.
            </p>
          </div>

          <div className="inline-flex rounded-xl bg-[#FAF6EE] p-1 ring-1 ring-[#E5DACB]">
            <button
              type="button"
              onClick={() => setInputMode("record")}
              className={`inline-flex items-center gap-1.5 rounded-lg px-3.5 py-2 text-xs font-semibold transition ${
                inputMode === "record"
                  ? "bg-white text-[#122347] shadow-sm"
                  : "text-[#64748B] hover:text-[#122347]"
              }`}
            >
              <Mic className="h-3.5 w-3.5" />
              Grabar promo
            </button>
            <button
              type="button"
              onClick={() => setInputMode("upload")}
              className={`inline-flex items-center gap-1.5 rounded-lg px-3.5 py-2 text-xs font-semibold transition ${
                inputMode === "upload"
                  ? "bg-white text-[#122347] shadow-sm"
                  : "text-[#64748B] hover:text-[#122347]"
              }`}
            >
              <Upload className="h-3.5 w-3.5" />
              Subir audio o video
            </button>
          </div>

          {inputMode === "record" ? (
            <div className="rounded-2xl border border-dashed border-[#D9CCB9] bg-[#FAF6EE] p-6 text-center">
              <button
                type="button"
                onClick={() => void toggleRecording()}
                disabled={stage === "uploading" || stage === "dubbing"}
                className={`inline-flex items-center justify-center gap-2.5 rounded-2xl px-6 py-4 text-sm font-semibold text-white transition disabled:opacity-50 ${
                  isRecording
                    ? "mic-ripple bg-[#D95338] shadow-lg shadow-[#D95338]/25"
                    : "bg-[#122347] hover:bg-[#1D3B7A]"
                }`}
              >
                {isRecording ? (
                  <>
                    <Square className="h-4 w-4 fill-current" />
                    Detener grabación ({formatSeconds(recordingSeconds)})
                  </>
                ) : (
                  <>
                    <Mic className="h-4 w-4" />
                    Grabar clip de 5 a 20 segundos
                  </>
                )}
              </button>
              <p className="mt-3 text-xs text-[#64748B]">
                Ejemplo: &ldquo;¡Hola! Los esperamos este fin de semana en El Tunco para probar nuestras clases de surf frente al mar.&rdquo;
              </p>
            </div>
          ) : (
            <label className="flex cursor-pointer flex-col items-center justify-center rounded-2xl border border-dashed border-[#D9CCB9] bg-[#FAF6EE] p-8 text-center transition hover:border-[#1D3B7A] hover:bg-[#EBF0FA]/50">
              <div className="mb-3 flex h-12 w-12 items-center justify-center rounded-2xl bg-white text-[#0D9488] shadow-sm ring-1 ring-[#E5DACB]">
                <Film className="h-6 w-6" />
              </div>
              <p className="text-sm font-semibold text-[#122347]">
                Selecciona un clip de audio o video
              </p>
              <p className="mt-1 text-xs text-[#64748B]">
                Formatos MP3, WAV, M4A, WEBM, MP4 o MOV
              </p>
              <input
                type="file"
                accept="audio/*,video/*"
                className="hidden"
                onChange={(e) => {
                  const file = e.target.files?.[0];
                  if (file) registerFile(file);
                }}
              />
            </label>
          )}

          {selectedFile && (
            <div className="rounded-2xl border border-[#E5DACB] bg-[#FAF6EE] p-4">
              <div className="mb-2 flex items-center justify-between text-xs">
                <span className="font-semibold text-[#122347]">
                  Clip listo: {selectedFile.name}
                </span>
                <span className="text-[#64748B]">
                  {(selectedFile.size / 1024 / 1024).toFixed(2)} MB
                </span>
              </div>
              {originalPreviewUrl &&
                (isVideoFile ? (
                  <video
                    src={originalPreviewUrl}
                    controls
                    className="max-h-48 w-full rounded-xl bg-black"
                  />
                ) : (
                  <audio src={originalPreviewUrl} controls className="w-full" />
                ))}
            </div>
          )}
        </section>

        {/* Settings & Progress Card */}
        <section className="flex flex-col justify-between space-y-5 rounded-3xl border border-[#E5DACB] bg-white p-6 shadow-sm">
          <div className="space-y-4">
            <div>
              <label className="mb-1.5 block text-xs font-semibold uppercase tracking-wider text-[#64748B]">
                Idioma original
              </label>
              <select
                value={sourceLang}
                onChange={(e) => setSourceLang(e.target.value)}
                className="w-full rounded-xl border border-[#D9CCB9] bg-[#FAF6EE] px-3.5 py-2.5 text-sm font-medium text-[#122347] outline-none focus:border-[#1D3B7A] focus:bg-white"
              >
                <option value="auto">Detección automática</option>
                {SUPPORTED_LANGUAGES.map((lang) => (
                  <option key={lang.code} value={lang.code}>
                    {lang.flag} {lang.label}
                  </option>
                ))}
              </select>
            </div>

            <div>
              <label className="mb-1.5 block text-xs font-semibold uppercase tracking-wider text-[#64748B]">
                Doblar a
              </label>
              <select
                value={targetLang}
                onChange={(e) => setTargetLang(e.target.value)}
                className="w-full rounded-xl border border-[#D9CCB9] bg-[#FAF6EE] px-3.5 py-2.5 text-sm font-semibold text-[#122347] outline-none focus:border-[#1D3B7A] focus:bg-white"
              >
                {VISITOR_LANGUAGES.map((lang) => (
                  <option key={lang.code} value={lang.code}>
                    {lang.flag} {lang.label} ({lang.nativeLabel})
                  </option>
                ))}
                <option value="es">🇸🇻 Español (Español)</option>
              </select>
              {isSameLanguage && (
                <p className="mt-2 rounded-xl border border-[#B8732A]/35 bg-[#B8732A]/10 px-3 py-2 text-xs font-medium text-[#78350F]">
                  El idioma de destino debe ser distinto al idioma original.
                </p>
              )}
            </div>

            {/* 3-Step Status */}
            <div className="space-y-2.5 rounded-2xl border border-[#E5DACB] bg-[#FAF6EE] p-4">
              {[
                {
                  label: "1. Subiendo clip original",
                  done: stage === "dubbing" || stage === "ready",
                  active: stage === "uploading",
                },
                {
                  label: "2. Traduciendo y clonando tu timbre",
                  done: stage === "ready",
                  active: stage === "dubbing",
                },
                {
                  label: "3. Audio doblado listo",
                  done: stage === "ready",
                  active: false,
                },
              ].map((step) => (
                <div
                  key={step.label}
                  className="flex items-center gap-2.5 text-xs font-medium"
                >
                  {step.done ? (
                    <CheckCircle2 className="h-4 w-4 text-[#0D9488]" />
                  ) : step.active ? (
                    <Loader2 className="h-4 w-4 animate-spin text-[#D95338]" />
                  ) : (
                    <span className="h-4 w-4 rounded-full border border-[#CBD5E1] bg-white" />
                  )}
                  <span
                    className={
                      step.done || step.active
                        ? "text-[#122347]"
                        : "text-[#94A3B8]"
                    }
                  >
                    {step.label}
                  </span>
                </div>
              ))}
              {statusText && (
                <p className="pt-1 text-xs text-[#475569]">{statusText}</p>
              )}
              {dubbingId && (
                <p className="font-mono text-[10px] text-[#94A3B8]">
                  ID: {dubbingId}
                </p>
              )}
            </div>
          </div>

          <button
            type="button"
            onClick={() => void startDubbing()}
            disabled={
              !selectedFile ||
              isSameLanguage ||
              stage === "uploading" ||
              stage === "dubbing"
            }
            className="flex w-full items-center justify-center gap-2 rounded-2xl bg-[#D95338] px-5 py-4 text-base font-semibold text-white shadow-md shadow-[#D95338]/25 transition hover:bg-[#C2452B] disabled:opacity-50"
          >
            {stage === "uploading" || stage === "dubbing" ? (
              <>
                <Loader2 className="h-5 w-5 animate-spin" />
                <span>Procesando doblaje...</span>
              </>
            ) : (
              <span>Doblar conservando tu voz</span>
            )}
          </button>
        </section>
      </div>

      {errorMsg && (
        <div className="rounded-xl border border-red-200 bg-red-50 px-4 py-3 text-sm text-red-700">
          {errorMsg}
        </div>
      )}

      {/* Side-by-side Result */}
      {dubbedAudioUrl && (
        <section className="rounded-3xl border border-[#0D9488]/30 bg-white p-6 shadow-sm">
          <div className="mb-4 flex flex-wrap items-center justify-between gap-3">
            <div>
              <span className="inline-flex items-center gap-1.5 rounded-full bg-[#0D9488]/10 px-2.5 py-0.5 text-xs font-semibold text-[#0F766E]">
                <CheckCircle2 className="h-3.5 w-3.5" />
                Doblaje completado
              </span>
              <h3 className="mt-1.5 font-display text-2xl font-semibold text-[#122347]">
                Comparativa: Original vs. {targetInfo.flag} {targetInfo.label}
              </h3>
            </div>

            <a
              href={dubbedAudioUrl}
              download={`vozlocal-doblado-${targetLang}.mp3`}
              className="inline-flex items-center gap-1.5 rounded-xl bg-[#122347] px-4 py-2.5 text-xs font-semibold text-white transition hover:bg-[#1D3B7A]"
            >
              <Download className="h-4 w-4" />
              Descargar audio doblado
            </a>
          </div>

          <div className="grid gap-4 md:grid-cols-2">
            <div className="rounded-2xl border border-[#E5DACB] bg-[#FAF6EE] p-4">
              <p className="mb-2 text-xs font-semibold uppercase tracking-wider text-[#64748B]">
                Original
              </p>
              {originalPreviewUrl &&
                (isVideoFile ? (
                  <video
                    src={originalPreviewUrl}
                    controls
                    className="max-h-56 w-full rounded-xl bg-black"
                  />
                ) : (
                  <audio src={originalPreviewUrl} controls className="w-full" />
                ))}
            </div>

            <div className="rounded-2xl border border-[#0D9488]/25 bg-[#0D9488]/[0.05] p-4">
              <p className="mb-2 text-xs font-semibold uppercase tracking-wider text-[#0F766E]">
                Doblado ({targetInfo.flag} {targetInfo.nativeLabel})
              </p>
              <audio src={dubbedAudioUrl} controls className="w-full" />
            </div>
          </div>
        </section>
      )}
    </div>
  );
}
