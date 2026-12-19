"use client";

import { useEffect, useRef } from "react";
import { Download, PlayCircle, X } from "lucide-react";
import { AnilWovenDivider, BrandMark } from "@/components/BrandMark";

interface DemoVideoModalProps {
  open: boolean;
  onClose: () => void;
}

export function DemoVideoModal({ open, onClose }: DemoVideoModalProps) {
  const videoRef = useRef<HTMLVideoElement | null>(null);

  useEffect(() => {
    if (!open) {
      if (videoRef.current) {
        videoRef.current.pause();
      }
      return;
    }

    const onKeyDown = (event: KeyboardEvent) => {
      if (event.key === "Escape") onClose();
    };
    window.addEventListener("keydown", onKeyDown);
    return () => window.removeEventListener("keydown", onKeyDown);
  }, [open, onClose]);

  if (!open) return null;

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-[#122347]/75 p-4 backdrop-blur-sm"
      role="dialog"
      aria-modal="true"
      aria-labelledby="demo-modal-title"
      onClick={onClose}
    >
      <div
        className="fade-up relative w-full max-w-4xl overflow-hidden rounded-3xl border border-[#E5DACB] bg-[#122347] text-[#FAF6EE] shadow-2xl"
        onClick={(e) => e.stopPropagation()}
      >
        <AnilWovenDivider className="h-1.5 w-full" />

        <div className="flex flex-wrap items-center justify-between gap-3 border-b border-white/10 px-6 py-4">
          <div className="flex items-center gap-3">
            <BrandMark className="h-9 w-9" variant="light" />
            <div>
              <h2
                id="demo-modal-title"
                className="font-display text-lg font-semibold text-[#FAF6EE]"
              >
                VozLocal · Demo cinematográfico
              </h2>
              <p className="text-xs text-slate-300">
                Con voz y paisaje sonoro generados por ElevenLabs
              </p>
            </div>
          </div>

          <div className="flex items-center gap-2">
            <a
              href="/demo/vozlocal-demo.mp4"
              download="vozlocal-demo.mp4"
              className="inline-flex items-center gap-1.5 rounded-xl border border-white/20 bg-white/10 px-3 py-1.5 text-xs font-semibold text-[#FAF6EE] transition hover:bg-white/20"
            >
              <Download className="h-3.5 w-3.5" />
              Descargar MP4
            </a>
            <button
              type="button"
              onClick={onClose}
              className="rounded-xl border border-white/20 bg-white/10 p-2 text-[#FAF6EE] transition hover:bg-white/20"
              aria-label="Cerrar demo"
            >
              <X className="h-4 w-4" />
            </button>
          </div>
        </div>

        <div className="bg-black">
          <video
            ref={videoRef}
            src="/demo/vozlocal-demo.mp4"
            poster="/demo/poster.png"
            controls
            autoPlay
            playsInline
            className="aspect-video w-full"
          />
        </div>

        <div className="flex flex-wrap items-center justify-between gap-2 px-6 py-3 text-xs text-slate-300">
          <span className="inline-flex items-center gap-1.5">
            <PlayCircle className="h-3.5 w-3.5 text-[#14B8A6]" />
            El Salvador · Mostrador en Vivo · Audio-Guía &amp; Menú · Doblaje de Reels
          </span>
          <span className="font-mono text-[10px] text-[#5EEAD4]">
            Eleven v4 · Eleven v4 Turbo · Sound Effects
          </span>
        </div>
      </div>
    </div>
  );
}
