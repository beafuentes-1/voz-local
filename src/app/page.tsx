"use client";

import { useEffect, useState } from "react";
import {
  AlertTriangle,
  AudioLines,
  Compass,
  Film,
  Languages,
} from "lucide-react";
import { LiveCounterTab } from "@/components/LiveCounterTab";
import { AudioGuideTab } from "@/components/AudioGuideTab";
import { ReelDubbingTab } from "@/components/ReelDubbingTab";
import type { VoiceSummary } from "@/lib/elevenlabs";

type ActiveTab = "counter" | "guide" | "dubbing";

interface HealthInfo {
  elevenLabsConfigured: boolean;
  llmProvider: string;
  defaultVoices: {
    host: string;
    guest: string;
  };
}

export default function HomePage() {
  const [activeTab, setActiveTab] = useState<ActiveTab>("counter");
  const [health, setHealth] = useState<HealthInfo | null>(null);
  const [voices, setVoices] = useState<VoiceSummary[]>([]);

  useEffect(() => {
    let cancelled = false;
    async function loadHealthAndVoices() {
      try {
        const res = await fetch("/api/health", { cache: "no-store" });
        if (!res.ok) return;
        const data = (await res.json()) as HealthInfo;
        if (cancelled) return;
        setHealth(data);

        if (data.elevenLabsConfigured) {
          const voicesRes = await fetch("/api/voices", { cache: "no-store" });
          if (!voicesRes.ok) return;
          const voicesData = (await voicesRes.json()) as {
            voices?: VoiceSummary[];
          };
          if (!cancelled && Array.isArray(voicesData.voices)) {
            setVoices(voicesData.voices);
          }
        }
      } catch {
        // Leave initial state quietly on transient error
      }
    }

    void loadHealthAndVoices();
    return () => {
      cancelled = true;
    };
  }, []);

  const tabs: Array<{
    id: ActiveTab;
    label: string;
    subtitle: string;
    icon: typeof Languages;
  }> = [
    {
      id: "counter",
      label: "Mostrador en Vivo",
      subtitle: "Scribe v3 + Eleven v4 Turbo",
      icon: Languages,
    },
    {
      id: "guide",
      label: "Audio-Guía & Menú",
      subtitle: "Eleven v4 + Dialogue + SFX",
      icon: Compass,
    },
    {
      id: "dubbing",
      label: "Doblaje de Reels",
      subtitle: "Dubbing API",
      icon: Film,
    },
  ];

  return (
    <div className="min-h-screen bg-[#FAF7F2]">
      <header className="border-b border-[#E7E2D8] bg-white/85 backdrop-blur">
        <div className="mx-auto flex max-w-6xl flex-col gap-4 px-4 py-5 sm:flex-row sm:items-center sm:justify-between sm:px-6">
          <div className="flex items-center gap-3.5">
            <div className="flex h-11 w-11 items-center justify-center rounded-2xl bg-gradient-to-br from-[#0D9488] to-[#0F766E] text-white shadow-md shadow-[#0D9488]/20">
              <AudioLines className="h-6 w-6" />
            </div>
            <div>
              <h1 className="font-display text-2xl font-semibold tracking-tight text-[#0F172A]">
                VozLocal
              </h1>
              <p className="text-xs font-medium text-[#64748B]">
                Puente de voz para negocios y turismo en El Salvador
              </p>
            </div>
          </div>

          <div className="flex items-center gap-2.5">
            <span
              className={`inline-flex items-center gap-2 rounded-full border px-3 py-1.5 text-xs font-semibold ${
                health === null
                  ? "border-[#E7E2D8] bg-[#FAF7F2] text-[#64748B]"
                  : health.elevenLabsConfigured
                    ? "border-[#0D9488]/25 bg-[#0D9488]/10 text-[#0F766E]"
                    : "border-amber-300 bg-amber-50 text-amber-800"
              }`}
            >
              <span
                className={`h-2 w-2 rounded-full ${
                  health === null
                    ? "bg-[#94A3B8]"
                    : health.elevenLabsConfigured
                      ? "bg-[#0D9488]"
                      : "bg-amber-500"
                }`}
              />
              {health === null
                ? "Verificando conexión..."
                : health.elevenLabsConfigured
                  ? "ElevenLabs conectado"
                  : "Falta API key"}
            </span>
          </div>
        </div>
      </header>

      <main className="mx-auto max-w-6xl space-y-6 px-4 py-6 sm:px-6 sm:py-8">
        {health && !health.elevenLabsConfigured && (
          <div className="flex items-start gap-3 rounded-2xl border border-amber-200 bg-amber-50 px-4 py-3.5 text-sm text-amber-900">
            <AlertTriangle className="mt-0.5 h-5 w-5 shrink-0 text-amber-600" />
            <div>
              <p className="font-semibold">
                Configura tu clave de ElevenLabs para activar la voz
              </p>
              <p className="mt-0.5 text-xs text-amber-800">
                Copia <code className="rounded bg-amber-100 px-1 py-0.5 font-mono">.env.example</code> a{" "}
                <code className="rounded bg-amber-100 px-1 py-0.5 font-mono">.env.local</code>, agrega{" "}
                <code className="rounded bg-amber-100 px-1 py-0.5 font-mono">ELEVENLABS_API_KEY</code> y reinicia el servidor.
              </p>
            </div>
          </div>
        )}

        {/* Navigation Tabs */}
        <nav
          aria-label="Módulos de VozLocal"
          className="grid gap-3 sm:grid-cols-3"
        >
          {tabs.map((tab) => {
            const Icon = tab.icon;
            const active = activeTab === tab.id;
            return (
              <button
                key={tab.id}
                type="button"
                onClick={() => setActiveTab(tab.id)}
                className={`flex items-center gap-3.5 rounded-2xl border px-4 py-3.5 text-left transition ${
                  active
                    ? "border-[#0D9488] bg-white shadow-md shadow-[#0D9488]/10 ring-1 ring-[#0D9488]/25"
                    : "border-[#E7E2D8] bg-white/60 hover:border-[#C7BFB2] hover:bg-white"
                }`}
              >
                <div
                  className={`flex h-10 w-10 shrink-0 items-center justify-center rounded-xl ${
                    active
                      ? "bg-[#0D9488] text-white"
                      : "bg-[#FAF7F2] text-[#475569]"
                  }`}
                >
                  <Icon className="h-5 w-5" />
                </div>
                <div className="min-w-0">
                  <p className="truncate text-sm font-semibold text-[#0F172A]">
                    {tab.label}
                  </p>
                  <p className="truncate text-[11px] font-medium text-[#64748B]">
                    {tab.subtitle}
                  </p>
                </div>
              </button>
            );
          })}
        </nav>

        {/* Active Module */}
        {activeTab === "counter" && (
          <LiveCounterTab
            voices={voices}
            defaultHostVoiceId={health?.defaultVoices.host || "EXAVITQu4vr4xnSDxMaL"}
            defaultGuestVoiceId={health?.defaultVoices.guest || "JBFqnCBsd6RMkjVDRZzb"}
          />
        )}
        {activeTab === "guide" && (
          <AudioGuideTab llmProvider={health?.llmProvider || "builtin"} />
        )}
        {activeTab === "dubbing" && <ReelDubbingTab />}
      </main>

      <footer className="mt-12 border-t border-[#E7E2D8] bg-white/70">
        <div className="mx-auto flex max-w-6xl flex-col gap-2 px-4 py-5 text-xs text-[#64748B] sm:flex-row sm:items-center sm:justify-between sm:px-6">
          <p className="font-medium text-[#475569]">
            VozLocal · Hecho para conectar negocios locales de El Salvador con viajeros de todo el mundo
          </p>
          <p className="font-mono text-[11px] text-[#94A3B8]">
            Eleven v4 · Eleven v4 Turbo · Scribe v3 · Text-to-Dialogue · Sound Effects · Dubbing
          </p>
        </div>
      </footer>
    </div>
  );
}
