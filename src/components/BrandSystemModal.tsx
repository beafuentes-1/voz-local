"use client";

import { useEffect, useState } from "react";
import { Check, Copy, Palette, Sparkles, Type, X } from "lucide-react";
import {
  AnilWovenDivider,
  BrandMark,
  TopographicBackdrop,
} from "@/components/BrandMark";

interface BrandSystemModalProps {
  open: boolean;
  onClose: () => void;
}

const COLOR_SWATCHES = [
  {
    name: "Añil Profundo",
    origin: "Tinte artesanal de Suchitoto",
    hex: "#122347",
    role: "Hero, consola de mezcla, acentos",
    textDark: false,
  },
  {
    name: "Añil Salvadoreño",
    origin: "Identidad y bandera nacional",
    hex: "#1D3B7A",
    role: "Botones primarios, pestañas activas",
    textDark: false,
  },
  {
    name: "Turquesa Ilamatepec",
    origin: "Laguna del volcán y costa pacífica",
    hex: "#0D9488",
    role: "Audio en vivo, ondas, confirmaciones",
    textDark: false,
  },
  {
    name: "Atardecer Pacífico",
    origin: "Cielos de El Tunco y Maquilishuat",
    hex: "#D95338",
    role: "Visitante, grabación, doblaje",
    textDark: false,
  },
  {
    name: "Café de Altura",
    origin: "Cosechas de Ataco y Apaneca",
    hex: "#B8732A",
    role: "Insignias culturales y detalles",
    textDark: false,
  },
  {
    name: "Pergamino",
    origin: "Luz cálida y papel editorial",
    hex: "#FAF6EE",
    role: "Fondo principal de la aplicación",
    textDark: true,
  },
  {
    name: "Arena Volcánica",
    origin: "Playas negras y piedra de taller",
    hex: "#F2EAE0",
    role: "Tarjetas secundarias y etiquetas",
    textDark: true,
  },
  {
    name: "Basalto",
    origin: "Roca volcánica salvadoreña",
    hex: "#111827",
    role: "Tinta principal y alta legibilidad",
    textDark: false,
  },
];

export function BrandSystemModal({ open, onClose }: BrandSystemModalProps) {
  const [copiedHex, setCopiedHex] = useState<string | null>(null);

  useEffect(() => {
    if (!open) return;
    const onKeyDown = (event: KeyboardEvent) => {
      if (event.key === "Escape") onClose();
    };
    window.addEventListener("keydown", onKeyDown);
    return () => window.removeEventListener("keydown", onKeyDown);
  }, [open, onClose]);

  if (!open) return null;

  function copyHex(hex: string) {
    navigator.clipboard?.writeText(hex).catch(() => {});
    setCopiedHex(hex);
    setTimeout(() => {
      setCopiedHex((prev) => (prev === hex ? null : prev));
    }, 1400);
  }

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-[#122347]/65 p-4 backdrop-blur-sm"
      role="dialog"
      aria-modal="true"
      aria-labelledby="brand-modal-title"
      onClick={onClose}
    >
      <div
        className="fade-up relative w-full max-w-4xl overflow-hidden rounded-3xl border border-[#E5DACB] bg-[#FAF6EE] shadow-2xl"
        onClick={(e) => e.stopPropagation()}
      >
        <AnilWovenDivider className="h-1.5 w-full" />
        <div className="max-h-[86vh] overflow-y-auto">

        {/* Header */}
        <div className="sticky top-0 z-10 flex items-center justify-between border-b border-[#E5DACB] bg-[#FAF6EE]/95 px-6 py-4 backdrop-blur">
          <div className="flex items-center gap-3">
            <BrandMark className="h-9 w-9" />
            <div>
              <h2
                id="brand-modal-title"
                className="font-display text-xl font-semibold text-[#122347]"
              >
                Identidad de Marca · VozLocal
              </h2>
              <p className="text-xs text-[#64748B]">
                Sistema visual inspirado en &ldquo;Añil, Volcán y Pacífico&rdquo;
              </p>
            </div>
          </div>

          <button
            type="button"
            onClick={onClose}
            className="rounded-xl border border-[#E5DACB] bg-white p-2 text-[#475569] transition hover:bg-[#F2EAE0] hover:text-[#122347]"
            aria-label="Cerrar guía de marca"
          >
            <X className="h-4 w-4" />
          </button>
        </div>

        <div className="space-y-8 p-6">
          {/* Logo Lockups */}
          <section className="space-y-3">
            <h3 className="flex items-center gap-2 text-xs font-semibold uppercase tracking-wider text-[#1D3B7A]">
              <Sparkles className="h-3.5 w-3.5" />
              Logotipo y símbolos
            </h3>
            <div className="grid gap-4 sm:grid-cols-2">
              <div className="flex flex-col items-center justify-center rounded-2xl border border-[#E5DACB] bg-white p-7 text-center shadow-sm">
                <div className="flex items-center gap-3.5">
                  <BrandMark className="h-14 w-14" />
                  <div className="text-left">
                    <p className="font-display text-3xl font-semibold tracking-tight text-[#122347]">
                      VozLocal
                    </p>
                    <p className="text-[11px] font-semibold uppercase tracking-[0.16em] text-[#0D9488]">
                      El Salvador
                    </p>
                  </div>
                </div>
                <p className="mt-4 text-xs text-[#64748B]">
                  Versión clara · Para encabezados, menús e impresos de mesa
                </p>
              </div>

              <div className="relative flex flex-col items-center justify-center overflow-hidden rounded-2xl bg-[#122347] p-7 text-center text-white shadow-sm">
                <TopographicBackdrop className="absolute inset-0 h-full w-full text-white opacity-[0.09]" />
                <div className="relative flex items-center gap-3.5">
                  <BrandMark className="h-14 w-14" variant="light" />
                  <div className="text-left">
                    <p className="font-display text-3xl font-semibold tracking-tight text-[#FAF6EE]">
                      VozLocal
                    </p>
                    <p className="text-[11px] font-semibold uppercase tracking-[0.16em] text-[#14B8A6]">
                      El Salvador
                    </p>
                  </div>
                </div>
                <p className="relative mt-4 text-xs text-slate-300">
                  Versión Añil · Volcanes gemelos + onda sonora del Pacífico
                </p>
              </div>
            </div>
          </section>

          {/* Palette */}
          <section className="space-y-3">
            <div className="flex items-center justify-between">
              <h3 className="flex items-center gap-2 text-xs font-semibold uppercase tracking-wider text-[#1D3B7A]">
                <Palette className="h-3.5 w-3.5" />
                Paleta cromática (clic para copiar HEX)
              </h3>
            </div>
            <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
              {COLOR_SWATCHES.map((swatch) => {
                const isCopied = copiedHex === swatch.hex;
                return (
                  <button
                    key={swatch.hex}
                    type="button"
                    onClick={() => copyHex(swatch.hex)}
                    className="group flex h-full w-full flex-col items-stretch justify-start overflow-hidden rounded-2xl border border-[#E5DACB] bg-white text-left shadow-sm transition hover:-translate-y-0.5 hover:shadow-md"
                  >
                    <div
                      className="flex h-20 w-full items-end justify-between p-3"
                      style={{ backgroundColor: swatch.hex }}
                    >
                      <span
                        className={`rounded-md px-1.5 py-0.5 font-mono text-[11px] font-semibold ${
                          swatch.textDark
                            ? "bg-black/10 text-[#111827]"
                            : "bg-white/15 text-white"
                        }`}
                      >
                        {swatch.hex}
                      </span>
                      <span
                        className={`inline-flex h-6 w-6 items-center justify-center rounded-full ${
                          swatch.textDark
                            ? "bg-black/10 text-[#111827]"
                            : "bg-white/15 text-white"
                        }`}
                      >
                        {isCopied ? (
                          <Check className="h-3.5 w-3.5" />
                        ) : (
                          <Copy className="h-3 w-3 opacity-80" />
                        )}
                      </span>
                    </div>
                    <div className="w-full p-3">
                      <p className="text-sm font-semibold text-[#111827]">
                        {swatch.name}
                      </p>
                      <p className="text-[11px] text-[#0D9488]">{swatch.origin}</p>
                      <p className="mt-1 text-[11px] text-[#64748B]">
                        {swatch.role}
                      </p>
                    </div>
                  </button>
                );
              })}
            </div>
          </section>

          {/* Typography & Voice */}
          <section className="grid gap-4 md:grid-cols-2">
            <div className="space-y-3 rounded-2xl border border-[#E5DACB] bg-white p-5 shadow-sm">
              <h3 className="flex items-center gap-2 text-xs font-semibold uppercase tracking-wider text-[#1D3B7A]">
                <Type className="h-3.5 w-3.5" />
                Tipografía
              </h3>
              <div className="space-y-3">
                <div className="border-b border-[#F2EAE0] pb-3">
                  <p className="font-display text-2xl font-semibold text-[#122347]">
                    Fraunces Display
                  </p>
                  <p className="text-xs text-[#64748B]">
                    Títulos cálidos y editoriales con carácter artesanal
                  </p>
                </div>
                <div className="border-b border-[#F2EAE0] pb-3">
                  <p className="text-base font-semibold text-[#111827]">
                    Plus Jakarta Sans — Interfaz y conversación
                  </p>
                  <p className="text-xs text-[#64748B]">
                    Alta legibilidad en mostradores, tablets y pantallas móviles
                  </p>
                </div>
                <div>
                  <p className="font-mono text-xs font-medium text-[#0D9488]">
                    JetBrains Mono · scribe_v3 · eleven_v4_turbo ·{" "}
                    <span className="whitespace-nowrap">180 ms</span>
                  </p>
                  <p className="mt-1 text-xs text-[#64748B]">
                    Telemetría, latencia e indicadores de modelos
                  </p>
                </div>
              </div>
            </div>

            <div className="space-y-3 rounded-2xl border border-[#E5DACB] bg-white p-5 shadow-sm">
              <h3 className="text-xs font-semibold uppercase tracking-wider text-[#D95338]">
                Voz y tono · Hospitalidad salvadoreña
              </h3>
              <ul className="space-y-2.5 text-sm text-[#334155]">
                <li className="rounded-xl bg-[#FAF6EE] px-3.5 py-2.5">
                  <strong className="text-[#122347]">Cálido y directo:</strong>{" "}
                  frases claras pensadas para conversar frente a frente en un mostrador.
                </li>
                <li className="rounded-xl bg-[#FAF6EE] px-3.5 py-2.5">
                  <strong className="text-[#122347]">Identidad viva:</strong>{" "}
                  preserva nombres auténticos como <em>pupusas</em>, <em>loroco</em>,{" "}
                  <em>curtido</em>, <em>El Tunco</em>, <em>Ataco</em> e{" "}
                  <em>Ilamatepec</em>.
                </li>
                <li className="rounded-xl bg-[#FAF6EE] px-3.5 py-2.5">
                  <strong className="text-[#122347]">Sin clichés:</strong> diseño
                  contemporáneo inspirado en el añil de Suchitoto, el relieve volcánico y el Pacífico.
                </li>
              </ul>
            </div>
          </section>
        </div>
        </div>
      </div>
    </div>
  );
}
