"use client";

import { useEffect, useRef, useState } from "react";
import {
  ArrowLeftRight,
  Loader2,
  Mic,
  Send,
  Square,
  Trash2,
  Volume2,
  VolumeX,
} from "lucide-react";
import { formatSeconds, pickSupportedRecordingFormat } from "@/lib/audio";
import { DEMO_PHRASES, VISITOR_LANGUAGES, getLanguageByCode } from "@/lib/presets";
import type { VoiceSummary } from "@/lib/elevenlabs";

type SpeakerRole = "host" | "visitor";

interface ConversationTurn {
  id: string;
  speaker: SpeakerRole;
  sourceLang: string;
  targetLang: string;
  originalText: string;
  translatedText: string;
  audioUrl: string;
  sttModel?: string;
  ttsModel?: string;
  translationProvider?: string;
  latencyMs: number;
  createdAt: string;
}

interface LiveCounterTabProps {
  voices: VoiceSummary[];
  defaultHostVoiceId: string;
  defaultGuestVoiceId: string;
}

export function LiveCounterTab({
  voices,
  defaultHostVoiceId,
  defaultGuestVoiceId,
}: LiveCounterTabProps) {
  const [visitorLang, setVisitorLang] = useState("en");
  const [hostVoiceId, setHostVoiceId] = useState(defaultHostVoiceId);
  const [guestVoiceId, setGuestVoiceId] = useState(defaultGuestVoiceId);
  const [autoPlay, setAutoPlay] = useState(true);

  const [recordingRole, setRecordingRole] = useState<SpeakerRole | null>(null);
  const [recordingSeconds, setRecordingSeconds] = useState(0);
  const [busyRole, setBusyRole] = useState<SpeakerRole | null>(null);
  const [busyStep, setBusyStep] = useState<string>("");
  const [errorMsg, setErrorMsg] = useState<string | null>(null);

  const [hostDraft, setHostDraft] = useState("");
  const [visitorDraft, setVisitorDraft] = useState("");
  const [turns, setTurns] = useState<ConversationTurn[]>([]);
  const [playingTurnId, setPlayingTurnId] = useState<string | null>(null);

  const mediaRecorderRef = useRef<MediaRecorder | null>(null);
  const streamRef = useRef<MediaStream | null>(null);
  const chunksRef = useRef<Blob[]>([]);
  const timerRef = useRef<ReturnType<typeof setInterval> | null>(null);
  const activeAudioRef = useRef<HTMLAudioElement | null>(null);
  const audioUrlsRef = useRef<string[]>([]);
  const isMountedRef = useRef(true);

  useEffect(() => {
    if (voices.length === 0) {
      setHostVoiceId((prev) => prev || defaultHostVoiceId);
      setGuestVoiceId((prev) => prev || defaultGuestVoiceId);
      return;
    }
    const validIds = new Set(voices.map((v) => v.voiceId));
    setHostVoiceId((prev) =>
      prev && validIds.has(prev) ? prev : voices[0].voiceId,
    );
    setGuestVoiceId((prev) =>
      prev && validIds.has(prev)
        ? prev
        : (voices[1] || voices[0]).voiceId,
    );
  }, [voices, defaultHostVoiceId, defaultGuestVoiceId]);

  useEffect(() => {
    isMountedRef.current = true;
    return () => {
      isMountedRef.current = false;
      if (timerRef.current) clearInterval(timerRef.current);
      if (streamRef.current) {
        streamRef.current.getTracks().forEach((track) => track.stop());
      }
      if (activeAudioRef.current) {
        activeAudioRef.current.pause();
      }
      audioUrlsRef.current.forEach((url) => URL.revokeObjectURL(url));
    };
  }, []);

  const visitorLanguage = getLanguageByCode(visitorLang);

  function stopPlayback() {
    if (activeAudioRef.current) {
      activeAudioRef.current.pause();
      activeAudioRef.current.currentTime = 0;
      activeAudioRef.current = null;
    }
    setPlayingTurnId(null);
  }

  function playTurnAudio(turnId: string, url: string) {
    stopPlayback();
    const audio = new Audio(url);
    activeAudioRef.current = audio;
    setPlayingTurnId(turnId);
    audio.onended = () => setPlayingTurnId(null);
    audio.onerror = () => setPlayingTurnId(null);
    audio.play().catch(() => setPlayingTurnId(null));
  }

  async function processTurn(options: {
    role: SpeakerRole;
    text?: string;
    audioBlob?: Blob;
    audioExtension?: string;
  }) {
    const startedAt = performance.now();
    const sourceLang = options.role === "host" ? "es" : visitorLang;
    const targetLang = options.role === "host" ? visitorLang : "es";
    const targetVoiceId = options.role === "host" ? guestVoiceId : hostVoiceId;

    setErrorMsg(null);
    setBusyRole(options.role);

    try {
      let originalText = (options.text || "").trim();
      let sttModel: string | undefined;

      if (options.audioBlob) {
        setBusyStep("Transcribiendo con Scribe v3...");
        const formData = new FormData();
        const ext = options.audioExtension || "webm";
        formData.append(
          "audio",
          new File([options.audioBlob], `turn.${ext}`, {
            type: options.audioBlob.type || `audio/${ext}`,
          }),
        );
        formData.append("languageCode", sourceLang);

        const sttRes = await fetch("/api/stt", { method: "POST", body: formData });
        const sttData = (await sttRes.json()) as {
          text?: string;
          modelUsed?: string;
          error?: string;
        };
        if (!sttRes.ok) {
          throw new Error(sttData.error || "No se pudo transcribir el audio.");
        }
        originalText = (sttData.text || "").trim();
        sttModel = sttData.modelUsed;

        if (!originalText) {
          throw new Error("No se detectó voz clara. Intenta hablar un poco más cerca.");
        }
      }

      if (!originalText) return;

      setBusyStep("Traduciendo...");
      const trRes = await fetch("/api/translate", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ text: originalText, sourceLang, targetLang }),
      });
      const trData = (await trRes.json()) as {
        translatedText?: string;
        provider?: string;
        error?: string;
      };
      if (!trRes.ok || !trData.translatedText) {
        throw new Error(trData.error || "No se pudo traducir el mensaje.");
      }

      setBusyStep("Generando voz con Eleven v4 Turbo...");
      const ttsRes = await fetch("/api/tts", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          text: trData.translatedText,
          voiceId: targetVoiceId,
          mode: "turbo",
          languageCode: targetLang,
        }),
      });
      if (!ttsRes.ok) {
        const ttsErr = (await ttsRes.json().catch(() => ({}))) as { error?: string };
        throw new Error(ttsErr.error || "No se pudo generar la voz.");
      }

      const ttsModel = ttsRes.headers.get("X-Model-Used") || "eleven_v4_turbo";
      const audioBlob = await ttsRes.blob();
      const audioUrl = URL.createObjectURL(audioBlob);
      audioUrlsRef.current.push(audioUrl);

      const newTurn: ConversationTurn = {
        id: `${Date.now()}-${Math.random().toString(36).slice(2, 7)}`,
        speaker: options.role,
        sourceLang,
        targetLang,
        originalText,
        translatedText: trData.translatedText,
        audioUrl,
        sttModel,
        ttsModel,
        translationProvider: trData.provider,
        latencyMs: Math.round(performance.now() - startedAt),
        createdAt: new Date().toLocaleTimeString("es-SV", {
          hour: "2-digit",
          minute: "2-digit",
        }),
      };

      setTurns((prev) => [newTurn, ...prev]);

      if (options.role === "host") setHostDraft("");
      else setVisitorDraft("");

      if (autoPlay) {
        playTurnAudio(newTurn.id, audioUrl);
      }
    } catch (error) {
      setErrorMsg(
        error instanceof Error ? error.message : "Ocurrió un error inesperado.",
      );
    } finally {
      setBusyRole(null);
      setBusyStep("");
    }
  }

  async function toggleRecording(role: SpeakerRole) {
    if (recordingRole === role) {
      mediaRecorderRef.current?.stop();
      return;
    }
    if (recordingRole || busyRole) return;

    setErrorMsg(null);
    stopPlayback();

    try {
      if (!navigator.mediaDevices?.getUserMedia) {
        throw new Error(
          "Tu navegador no permite grabar audio. Usa las frases rápidas o el campo de texto.",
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
        stream.getTracks().forEach((track) => track.stop());
        streamRef.current = null;
        if (!isMountedRef.current) {
          chunksRef.current = [];
          return;
        }
        setRecordingRole(null);
        setRecordingSeconds(0);

        const blobType = recorder.mimeType || format.mimeType || "audio/webm";
        const recordedBlob = new Blob(chunksRef.current, { type: blobType });
        chunksRef.current = [];

        if (recordedBlob.size > 400) {
          void processTurn({
            role,
            audioBlob: recordedBlob,
            audioExtension: format.extension,
          });
        } else {
          setErrorMsg("La grabación fue demasiado corta. Intenta de nuevo.");
        }
      };

      recorder.start();
      setRecordingRole(role);
      setRecordingSeconds(0);
      timerRef.current = setInterval(() => {
        setRecordingSeconds((prev) => prev + 1);
      }, 1000);
    } catch (error) {
      setErrorMsg(
        error instanceof Error
          ? error.message
          : "Permite el acceso al micrófono para grabar.",
      );
      setRecordingRole(null);
    }
  }

  function clearConversation() {
    stopPlayback();
    audioUrlsRef.current.forEach((url) => URL.revokeObjectURL(url));
    audioUrlsRef.current = [];
    setTurns([]);
  }

  const visitorQuickPhrases =
    DEMO_PHRASES.visitor[visitorLang] || DEMO_PHRASES.visitor.en;

  return (
    <div className="space-y-6">
      {/* Control Strip */}
      <div className="flex flex-col gap-4 rounded-2xl border border-[#E5DACB] bg-white p-4 shadow-sm sm:flex-row sm:items-center sm:justify-between">
        <div className="flex flex-wrap items-center gap-3">
          <div className="flex items-center gap-2 rounded-xl border border-[#1D3B7A]/15 bg-[#EBF0FA] px-3 py-2 text-sm font-semibold text-[#122347]">
            <span>🇸🇻</span>
            <span>Español</span>
          </div>
          <ArrowLeftRight className="h-4 w-4 text-[#0D9488]" />
          <label className="flex items-center gap-2">
            <span className="sr-only">Idioma del visitante</span>
            <select
              value={visitorLang}
              onChange={(e) => setVisitorLang(e.target.value)}
              className="rounded-xl border border-[#D9CCB9] bg-white px-3 py-2 text-sm font-semibold text-[#122347] outline-none transition focus:border-[#1D3B7A] focus:ring-2 focus:ring-[#1D3B7A]/15"
            >
              {VISITOR_LANGUAGES.map((lang) => (
                <option key={lang.code} value={lang.code}>
                  {lang.flag} {lang.label} ({lang.nativeLabel})
                </option>
              ))}
            </select>
          </label>
        </div>

        <div className="flex flex-wrap items-center gap-3">
          {voices.length > 0 && (
            <div className="flex items-center gap-2 text-xs text-[#475569]">
              <select
                value={hostVoiceId}
                onChange={(e) => setHostVoiceId(e.target.value)}
                title="Voz para Español"
                className="max-w-[140px] rounded-lg border border-[#E5DACB] bg-[#FAF6EE] px-2 py-1.5 text-xs font-medium text-[#122347] outline-none focus:border-[#1D3B7A]"
              >
                {voices.map((v) => (
                  <option key={v.voiceId} value={v.voiceId}>
                    ES: {v.name}
                  </option>
                ))}
              </select>
              <select
                value={guestVoiceId}
                onChange={(e) => setGuestVoiceId(e.target.value)}
                title="Voz para Visitante"
                className="max-w-[140px] rounded-lg border border-[#E5DACB] bg-[#FAF6EE] px-2 py-1.5 text-xs font-medium text-[#122347] outline-none focus:border-[#1D3B7A]"
              >
                {voices.map((v) => (
                  <option key={v.voiceId} value={v.voiceId}>
                    {visitorLang.toUpperCase()}: {v.name}
                  </option>
                ))}
              </select>
            </div>
          )}

          <button
            type="button"
            onClick={() => setAutoPlay((prev) => !prev)}
            className={`inline-flex items-center gap-1.5 rounded-xl px-3 py-2 text-xs font-semibold transition ${
              autoPlay
                ? "bg-[#0D9488]/10 text-[#0F766E]"
                : "bg-[#F1ECE3] text-[#64748B]"
            }`}
          >
            {autoPlay ? (
              <Volume2 className="h-3.5 w-3.5" />
            ) : (
              <VolumeX className="h-3.5 w-3.5" />
            )}
            Reproducir al instante
          </button>
        </div>
      </div>

      {errorMsg && (
        <div className="rounded-xl border border-red-200 bg-red-50 px-4 py-3 text-sm text-red-700">
          {errorMsg}
        </div>
      )}

      {/* Dual Counter Cards */}
      <div className="grid gap-5 md:grid-cols-2">
        {/* Host Card */}
        <section className="relative flex flex-col justify-between overflow-hidden rounded-3xl border border-[#E5DACB] bg-white p-6 shadow-sm">
          <div
            className="absolute inset-x-0 top-0 h-1.5 bg-gradient-to-r from-[#122347] via-[#1D3B7A] to-[#0D9488]"
            aria-hidden="true"
          />
          <div>
            <div className="mb-4 flex items-center justify-between pt-1">
              <div>
                <p className="text-[11px] font-semibold uppercase tracking-[0.14em] text-[#1D3B7A]">
                  Anfitrión local
                </p>
                <h2 className="font-display text-2xl font-semibold text-[#122347]">
                  🇸🇻 Hablas Español
                </h2>
              </div>
              <span className="rounded-full border border-[#1D3B7A]/15 bg-[#EBF0FA] px-2.5 py-1 text-[11px] font-semibold text-[#1D3B7A]">
                → {visitorLanguage.flag} {visitorLanguage.label}
              </span>
            </div>

            <button
              type="button"
              onClick={() => void toggleRecording("host")}
              disabled={(busyRole !== null) || (recordingRole !== null && recordingRole !== "host")}
              className={`group flex w-full items-center justify-center gap-3 rounded-2xl px-5 py-5 text-base font-semibold transition disabled:opacity-50 ${
                recordingRole === "host"
                  ? "mic-ripple bg-[#D95338] text-white shadow-lg shadow-[#D95338]/25"
                  : "bg-[#122347] text-[#FAF6EE] shadow-md shadow-[#122347]/20 hover:bg-[#1D3B7A]"
              }`}
            >
              {busyRole === "host" ? (
                <>
                  <Loader2 className="h-5 w-5 animate-spin" />
                  <span>{busyStep}</span>
                </>
              ) : recordingRole === "host" ? (
                <>
                  <Square className="h-5 w-5 fill-current" />
                  <span>Detener y traducir ({formatSeconds(recordingSeconds)})</span>
                  <span className="flex h-5 items-end gap-0.5">
                    {[1, 2, 3, 4].map((n) => (
                      <span
                        key={n}
                        className="eq-bar w-1 rounded-full bg-white"
                        style={{ height: `${8 + n * 3}px` }}
                      />
                    ))}
                  </span>
                </>
              ) : (
                <>
                  <Mic className="h-5 w-5" />
                  <span>Hablar en español</span>
                </>
              )}
            </button>

            <form
              onSubmit={(e) => {
                e.preventDefault();
                if (!hostDraft.trim() || busyRole || recordingRole) return;
                void processTurn({ role: "host", text: hostDraft });
              }}
              className="mt-4 flex gap-2"
            >
              <input
                type="text"
                value={hostDraft}
                onChange={(e) => setHostDraft(e.target.value)}
                placeholder="O escribe una frase en español..."
                className="flex-1 rounded-xl border border-[#E5DACB] bg-[#FAF6EE] px-3.5 py-2.5 text-sm text-[#111827] placeholder:text-[#94A3B8] outline-none transition focus:border-[#1D3B7A] focus:bg-white"
              />
              <button
                type="submit"
                disabled={!hostDraft.trim() || busyRole !== null || recordingRole !== null}
                className="inline-flex items-center justify-center rounded-xl bg-[#122347] px-3.5 py-2.5 text-white transition hover:bg-[#1D3B7A] disabled:opacity-40"
                aria-label="Enviar mensaje en español"
              >
                <Send className="h-4 w-4" />
              </button>
            </form>
          </div>

          <div className="mt-5">
            <p className="mb-2 text-[11px] font-semibold uppercase tracking-wider text-[#64748B]">
              Frases rápidas
            </p>
            <div className="flex flex-wrap gap-2">
              {DEMO_PHRASES.host.map((phrase) => (
                <button
                  key={phrase}
                  type="button"
                  disabled={busyRole !== null || recordingRole !== null}
                  onClick={() => void processTurn({ role: "host", text: phrase })}
                  className="rounded-xl border border-[#E5DACB] bg-[#FAF6EE] px-3 py-1.5 text-left text-xs text-[#334155] transition hover:border-[#1D3B7A] hover:bg-[#EBF0FA] disabled:opacity-40"
                >
                  {phrase}
                </button>
              ))}
            </div>
          </div>
        </section>

        {/* Visitor Card */}
        <section className="relative flex flex-col justify-between overflow-hidden rounded-3xl border border-[#E5DACB] bg-white p-6 shadow-sm">
          <div
            className="absolute inset-x-0 top-0 h-1.5 bg-gradient-to-r from-[#D95338] via-[#E17347] to-[#B8732A]"
            aria-hidden="true"
          />
          <div>
            <div className="mb-4 flex items-center justify-between pt-1">
              <div>
                <p className="text-[11px] font-semibold uppercase tracking-[0.14em] text-[#D95338]">
                  Visitante internacional
                </p>
                <h2 className="font-display text-2xl font-semibold text-[#122347]">
                  {visitorLanguage.flag} Habla {visitorLanguage.label}
                </h2>
              </div>
              <span className="rounded-full border border-[#D95338]/20 bg-[#D95338]/10 px-2.5 py-1 text-[11px] font-semibold text-[#B43D25]">
                → 🇸🇻 Español
              </span>
            </div>

            <button
              type="button"
              onClick={() => void toggleRecording("visitor")}
              disabled={(busyRole !== null) || (recordingRole !== null && recordingRole !== "visitor")}
              className={`group flex w-full items-center justify-center gap-3 rounded-2xl px-5 py-5 text-base font-semibold transition disabled:opacity-50 ${
                recordingRole === "visitor"
                  ? "mic-ripple bg-[#122347] text-white shadow-lg"
                  : "bg-[#D95338] text-white shadow-md shadow-[#D95338]/25 hover:bg-[#C2452B]"
              }`}
            >
              {busyRole === "visitor" ? (
                <>
                  <Loader2 className="h-5 w-5 animate-spin" />
                  <span>{busyStep}</span>
                </>
              ) : recordingRole === "visitor" ? (
                <>
                  <Square className="h-5 w-5 fill-current" />
                  <span>Detener y traducir ({formatSeconds(recordingSeconds)})</span>
                  <span className="flex h-5 items-end gap-0.5">
                    {[1, 2, 3, 4].map((n) => (
                      <span
                        key={n}
                        className="eq-bar w-1 rounded-full bg-white"
                        style={{ height: `${8 + n * 3}px` }}
                      />
                    ))}
                  </span>
                </>
              ) : (
                <>
                  <Mic className="h-5 w-5" />
                  <span>Hablar en {visitorLanguage.label.toLowerCase()}</span>
                </>
              )}
            </button>

            <form
              onSubmit={(e) => {
                e.preventDefault();
                if (!visitorDraft.trim() || busyRole || recordingRole) return;
                void processTurn({ role: "visitor", text: visitorDraft });
              }}
              className="mt-4 flex gap-2"
            >
              <input
                type="text"
                value={visitorDraft}
                onChange={(e) => setVisitorDraft(e.target.value)}
                placeholder={`O escribe en ${visitorLanguage.nativeLabel}...`}
                className="flex-1 rounded-xl border border-[#E5DACB] bg-[#FAF6EE] px-3.5 py-2.5 text-sm text-[#111827] placeholder:text-[#94A3B8] outline-none transition focus:border-[#D95338] focus:bg-white"
              />
              <button
                type="submit"
                disabled={!visitorDraft.trim() || busyRole !== null || recordingRole !== null}
                className="inline-flex items-center justify-center rounded-xl bg-[#122347] px-3.5 py-2.5 text-white transition hover:bg-[#1D3B7A] disabled:opacity-40"
                aria-label="Enviar mensaje del visitante"
              >
                <Send className="h-4 w-4" />
              </button>
            </form>
          </div>

          <div className="mt-5">
            <p className="mb-2 text-[11px] font-semibold uppercase tracking-wider text-[#64748B]">
              Frases de ejemplo ({visitorLanguage.nativeLabel})
            </p>
            <div className="flex flex-wrap gap-2">
              {visitorQuickPhrases.map((phrase) => (
                <button
                  key={phrase}
                  type="button"
                  disabled={busyRole !== null || recordingRole !== null}
                  onClick={() => void processTurn({ role: "visitor", text: phrase })}
                  className="rounded-xl border border-[#E5DACB] bg-[#FAF6EE] px-3 py-1.5 text-left text-xs text-[#334155] transition hover:border-[#D95338] hover:bg-[#D95338]/[0.06] disabled:opacity-40"
                >
                  {phrase}
                </button>
              ))}
            </div>
          </div>
        </section>
      </div>

      {/* Live Bilingual Transcript */}
      <section className="rounded-3xl border border-[#E5DACB] bg-white p-6 shadow-sm">
        <div className="mb-4 flex items-center justify-between">
          <div>
            <h3 className="font-display text-xl font-semibold text-[#122347]">
              Conversación en vivo
            </h3>
            <p className="text-xs text-[#64748B]">
              Subtítulos bilingües de alta legibilidad para mostrar en el mostrador
            </p>
          </div>
          {turns.length > 0 && (
            <button
              type="button"
              onClick={clearConversation}
              className="inline-flex items-center gap-1.5 rounded-xl border border-[#E5DACB] px-3 py-1.5 text-xs font-medium text-[#64748B] transition hover:bg-[#FAF6EE] hover:text-[#122347]"
            >
              <Trash2 className="h-3.5 w-3.5" />
              Limpiar
            </button>
          )}
        </div>

        {turns.length === 0 ? (
          <div className="rounded-2xl border border-dashed border-[#D9CCB9] bg-[#FAF6EE] px-6 py-10 text-center">
            <p className="text-sm font-semibold text-[#122347]">
              Graba un mensaje o toca una frase rápida para iniciar la traducción.
            </p>
            <p className="mt-1 font-mono text-[11px] text-[#64748B]">
              Scribe v3 → Traducción de hospitalidad → Eleven v4 Turbo
            </p>
          </div>
        ) : (
          <div className="space-y-3">
            {turns.map((turn) => {
              const isHost = turn.speaker === "host";
              const src = getLanguageByCode(turn.sourceLang);
              const tgt = getLanguageByCode(turn.targetLang);
              const isPlaying = playingTurnId === turn.id;
              return (
                <article
                  key={turn.id}
                  className={`fade-up rounded-2xl border p-5 transition ${
                    isHost
                      ? "border-[#1D3B7A]/20 bg-[#EBF0FA]/55"
                      : "border-[#D95338]/20 bg-[#D95338]/[0.05]"
                  }`}
                >
                  <div className="flex flex-wrap items-start justify-between gap-3">
                    <div className="space-y-1.5">
                      <div className="flex flex-wrap items-center gap-2 text-xs">
                        <span
                          className={`rounded-full px-2.5 py-0.5 font-semibold ${
                            isHost
                              ? "bg-[#122347] text-[#FAF6EE]"
                              : "bg-[#D95338] text-white"
                          }`}
                        >
                          {isHost ? "Anfitrión" : "Visitante"} · {src.flag} → {tgt.flag}
                        </span>
                        <span className="text-[#64748B]">{turn.createdAt}</span>
                        <span className="rounded-md bg-white px-1.5 py-0.5 font-mono text-[10px] text-[#475569] ring-1 ring-[#E5DACB]">
                          {turn.latencyMs} ms
                        </span>
                        {turn.sttModel && (
                          <span className="rounded-md bg-white px-1.5 py-0.5 font-mono text-[10px] text-[#475569] ring-1 ring-[#E5DACB]">
                            {turn.sttModel}
                          </span>
                        )}
                        {turn.ttsModel && (
                          <span className="rounded-md bg-white px-1.5 py-0.5 font-mono text-[10px] text-[#0D9488] ring-1 ring-[#0D9488]/25">
                            {turn.ttsModel}
                          </span>
                        )}
                      </div>

                      <p className="text-xs text-[#475569]">
                        <strong className="font-semibold text-[#122347]">Original:</strong>{" "}
                        {turn.originalText}
                      </p>
                      <p className="font-display text-xl font-semibold leading-snug text-[#111827] sm:text-2xl">
                        {turn.translatedText}
                      </p>
                    </div>

                    <button
                      type="button"
                      onClick={() =>
                        isPlaying
                          ? stopPlayback()
                          : playTurnAudio(turn.id, turn.audioUrl)
                      }
                      className={`inline-flex shrink-0 items-center gap-2 rounded-xl px-4 py-2.5 text-xs font-semibold transition ${
                        isPlaying
                          ? "bg-[#122347] text-white shadow-sm"
                          : "bg-white text-[#122347] ring-1 ring-[#D9CCB9] hover:bg-[#FAF6EE]"
                      }`}
                    >
                      {isPlaying ? (
                        <span className="flex h-3.5 items-end gap-0.5">
                          {[1, 2, 3].map((n) => (
                            <span
                              key={n}
                              className="eq-bar w-0.5 rounded-full bg-[#14B8A6]"
                              style={{ height: `${6 + n * 3}px` }}
                            />
                          ))}
                        </span>
                      ) : (
                        <Volume2 className="h-4 w-4 text-[#0D9488]" />
                      )}
                      {isPlaying ? "Reproduciendo" : "Escuchar"}
                    </button>
                  </div>
                </article>
              );
            })}
          </div>
        )}
      </section>
    </div>
  );
}
