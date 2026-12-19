"use client";

import { useEffect, useState } from "react";
import {
  AlertTriangle,
  Compass,
  Film,
  Languages,
  Palette,
  PlayCircle,
} from "lucide-react";
import { LiveCounterTab } from "@/components/LiveCounterTab";
import { AudioGuideTab } from "@/components/AudioGuideTab";
import { ReelDubbingTab } from "@/components/ReelDubbingTab";
import {
  AnilWovenDivider,
  BrandMark,
  TopographicBackdrop,
} from "@/components/BrandMark";
import { BrandSystemModal } from "@/components/BrandSystemModal";
import { DemoVideoModal } from "@/components/DemoVideoModal";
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

const DESTINATIONS = [
  "El Tunco",
  "Olocuilta",
  "Ataco",
  "Suchitoto",
  "Ilamatepec",
];

export default function HomePage() {
  const [activeTab, setActiveTab] = useState<ActiveTab>("counter");
  const [health, setHealth] = useState<HealthInfo | null>(null);
  const [voices, setVoices] = useState<VoiceSummary[]>([]);
  const [brandOpen, setBrandOpen] = useState(false);
  const [demoOpen, setDemoOpen] = useState(false);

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
    <div className="min-h-screen bg-[#FAF6EE]">
      {/* Craft ribbon inspired by Suchitoto indigo textiles */}
      <AnilWovenDivider className="h-1.5 w-full" />

      <header className="sticky top-0 z-30 border-b border-[#E5DACB] bg-[#FAF6EE]/90 backdrop-blur-md">
        <div className="mx-auto flex max-w-6xl flex-col gap-3 px-4 py-3.5 sm:flex-row sm:items-center sm:justify-between sm:px-6">
          <div className="flex items-center gap-3.5">
            <BrandMark className="h-11 w-11 shrink-0 shadow-sm" />
            <div>
              <div className="flex items-center gap-2">
                <h1 className="font-display text-2xl font-semibold leading-none tracking-tight text-[#122347]">
                  VozLocal
                </h1>
                <span className="hidden rounded-full bg-[#1D3B7A]/10 px-2 py-0.5 text-[10px] font-semibold uppercase tracking-wider text-[#1D3B7A] sm:inline-flex">
                  El Salvador
                </span>
              </div>
              <p className="mt-1 text-xs font-medium text-[#64748B]">
                Puente de voz para negocios y turismo local
              </p>
            </div>
          </div>

          <div className="flex flex-wrap items-center gap-2.5">
            <button
              type="button"
              onClick={() => setDemoOpen(true)}
              className="inline-flex items-center gap-1.5 rounded-full border border-[#D95338]/30 bg-[#D95338]/10 px-3 py-1.5 text-xs font-semibold text-[#B43D25] shadow-xs transition hover:border-[#D95338]/50 hover:bg-[#D95338]/15"
            >
              <PlayCircle className="h-3.5 w-3.5 text-[#D95338]" />
              Ver demo
            </button>

            <button
              type="button"
              onClick={() => setBrandOpen(true)}
              className="inline-flex items-center gap-1.5 rounded-full border border-[#E5DACB] bg-white px-3 py-1.5 text-xs font-semibold text-[#122347] shadow-xs transition hover:border-[#1D3B7A]/40 hover:bg-[#EBF0FA]"
            >
              <Palette className="h-3.5 w-3.5 text-[#1D3B7A]" />
              Identidad
            </button>

            <span
              className={`inline-flex items-center gap-2 rounded-full border px-3 py-1.5 text-xs font-semibold ${
                health === null
                  ? "border-[#E5DACB] bg-white text-[#64748B]"
                  : health.elevenLabsConfigured
                    ? "border-[#0D9488]/30 bg-[#0D9488]/10 text-[#0F766E]"
                    : "border-[#B8732A]/40 bg-[#B8732A]/10 text-[#92400E]"
              }`}
            >
              <span
                className={`h-2 w-2 rounded-full ${
                  health === null
                    ? "bg-[#94A3B8]"
                    : health.elevenLabsConfigured
                      ? "bg-[#0D9488]"
                      : "bg-[#B8732A]"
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

      <main className="mx-auto max-w-6xl space-y-6 px-4 py-6 sm:px-6 sm:py-7">
        {/* Compact Añil Salvadoreño Hero Banner */}
        <section className="relative overflow-hidden rounded-3xl bg-gradient-to-br from-[#122347] via-[#173063] to-[#1D3B7A] px-6 py-6 text-[#FAF6EE] shadow-lg shadow-[#122347]/15 sm:px-8">
          <TopographicBackdrop className="absolute inset-0 h-full w-full text-white opacity-[0.08]" />
          <div className="pointer-events-none absolute -right-16 -top-16 h-52 w-52 rounded-full bg-[#14B8A6]/20 blur-3xl" />
          <div className="pointer-events-none absolute -bottom-20 left-10 h-44 w-44 rounded-full bg-[#D95338]/20 blur-3xl" />

          <div className="relative flex flex-col gap-4 lg:flex-row lg:items-end lg:justify-between">
            <div className="max-w-2xl">
              <p className="mb-1.5 text-[11px] font-semibold uppercase tracking-[0.2em] text-[#14B8A6]">
                Añil · Volcán · Pacífico
              </p>
              <h2 className="font-display text-2xl font-semibold tracking-tight text-white sm:text-3xl">
                Tu voz local, entendida en cualquier idioma
              </h2>
              <p className="mt-1.5 text-sm text-slate-200">
                Conversa en vivo en el mostrador, crea audio-guías con ambiente real y dobla tus promos conservando tu propia voz.
              </p>
            </div>

            <div className="flex flex-wrap gap-1.5">
              {DESTINATIONS.map((spot) => (
                <span
                  key={spot}
                  className="rounded-full border border-white/15 bg-white/10 px-2.5 py-1 text-[11px] font-medium text-[#FAF6EE] backdrop-blur-sm"
                >
                  {spot}
                </span>
              ))}
            </div>
          </div>
        </section>

        {health && !health.elevenLabsConfigured && (
          <div className="flex items-start gap-3 rounded-2xl border border-[#B8732A]/35 bg-[#B8732A]/10 px-4 py-3.5 text-sm text-[#78350F]">
            <AlertTriangle className="mt-0.5 h-5 w-5 shrink-0 text-[#B8732A]" />
            <div>
              <p className="font-semibold">
                Configura tu clave de ElevenLabs para activar la voz
              </p>
              <p className="mt-0.5 text-xs text-[#92400E]">
                Agrega <code className="rounded bg-white/70 px-1 py-0.5 font-mono">ELEVENLABS_API_KEY</code> en{" "}
                <code className="rounded bg-white/70 px-1 py-0.5 font-mono">.env.local</code> y reinicia el servidor.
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
                className={`group relative flex items-center gap-3.5 overflow-hidden rounded-2xl border px-4 py-3.5 text-left transition ${
                  active
                    ? "border-[#1D3B7A] bg-white shadow-md shadow-[#122347]/10 ring-1 ring-[#1D3B7A]/20"
                    : "border-[#E5DACB] bg-white/75 hover:border-[#CBBDA7] hover:bg-white"
                }`}
              >
                {active && (
                  <span
                    className="absolute inset-y-2.5 left-0 w-1 rounded-r-full bg-[#1D3B7A]"
                    aria-hidden="true"
                  />
                )}
                <div
                  className={`flex h-10 w-10 shrink-0 items-center justify-center rounded-xl transition ${
                    active
                      ? "bg-[#122347] text-[#14B8A6] shadow-xs"
                      : "bg-[#F2EAE0] text-[#475569] group-hover:text-[#122347]"
                  }`}
                >
                  <Icon className="h-5 w-5" />
                </div>
                <div className="min-w-0">
                  <p
                    className={`truncate text-sm font-semibold ${
                      active ? "text-[#122347]" : "text-[#111827]"
                    }`}
                  >
                    {tab.label}
                  </p>
                  <p className="truncate font-mono text-[10px] font-medium text-[#64748B]">
                    {tab.subtitle}
                  </p>
                </div>
              </button>
            );
          })}
        </nav>

        {/* Active Modules (kept mounted to preserve turns, audio, and dubbing jobs across switches) */}
        <div
          className={activeTab === "counter" ? "fade-up block" : "hidden"}
          aria-hidden={activeTab !== "counter"}
        >
          <LiveCounterTab
            voices={voices}
            defaultHostVoiceId={
              health?.defaultVoices.host || "EXAVITQu4vr4xnSDxMaL"
            }
            defaultGuestVoiceId={
              health?.defaultVoices.guest || "JBFqnCBsd6RMkjVDRZzb"
            }
          />
        </div>
        <div
          className={activeTab === "guide" ? "fade-up block" : "hidden"}
          aria-hidden={activeTab !== "guide"}
        >
          <AudioGuideTab llmProvider={health?.llmProvider || "builtin"} />
        </div>
        <div
          className={activeTab === "dubbing" ? "fade-up block" : "hidden"}
          aria-hidden={activeTab !== "dubbing"}
        >
          <ReelDubbingTab />
        </div>
      </main>

      <footer className="mt-12 border-t border-[#E5DACB] bg-white/80">
        <div className="mx-auto flex max-w-6xl flex-col gap-4 px-4 py-6 text-xs text-[#64748B] sm:flex-row sm:items-center sm:justify-between sm:px-6">
          <div className="flex items-center gap-3">
            <BrandMark className="h-8 w-8 shrink-0" />
            <div>
              <p className="font-semibold text-[#122347]">
                VozLocal · Hecho para El Salvador
              </p>
              <p className="text-[11px] text-[#64748B]">
                Conectando negocios locales con viajeros de todo el mundo
              </p>
            </div>
          </div>

          <div className="flex flex-wrap items-center gap-2">
            <span className="rounded-md bg-[#F2EAE0] px-2 py-1 font-mono text-[10px] text-[#475569]">
              Eleven v4 · v4 Turbo · Scribe v3 · Dialogue · SFX · Dubbing
            </span>
            <button
              type="button"
              onClick={() => setBrandOpen(true)}
              className="rounded-md border border-[#E5DACB] bg-white px-2.5 py-1 text-[11px] font-semibold text-[#1D3B7A] transition hover:bg-[#EBF0FA]"
            >
              Ver identidad de marca
            </button>
          </div>
        </div>
      </footer>

      <BrandSystemModal open={brandOpen} onClose={() => setBrandOpen(false)} />
      <DemoVideoModal open={demoOpen} onClose={() => setDemoOpen(false)} />
    </div>
  );
}
