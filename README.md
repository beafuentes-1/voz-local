# VozLocal

**VozLocal** is a Spanish-first multilingual voice bridge, audio-guide studio, and clip dubbing web app designed for local businesses, hospitality teams, and tourism experiences in El Salvador.

All user-facing copy, presets, and live flows are presented in natural Spanish tailored to Salvadoran hospitality, while the codebase, folder structure, and documentation remain in English.

## Product Demo

[![VozLocal Cinematic Demo](public/demo/poster.png)](public/demo/vozlocal-demo.mp4)

**[Watch the cinematic demo with ElevenLabs audio (`public/demo/vozlocal-demo.mp4`)](public/demo/vozlocal-demo.mp4)** — also playable directly inside the app via the **Ver demo** button in the header.

## Features

### 1. Mostrador en Vivo (Two-Way Voice Interpreter)
- Turn-based voice translation between a local host speaking **Spanish** and an international visitor speaking **English, French, German, Portuguese, Japanese, or Italian**.
- Speech capture via browser `MediaRecorder` with cross-browser format detection (`webm`, `mp4`, `ogg`).
- Live bilingual transcript showing original text, translated text, latency in milliseconds, replay controls, and the exact models used for each turn.
- Built-in quick-phrase chips and text input fallback for fast live testing.

### 2. Audio-Guía & Menú (Expressive Guides & Soundscapes)
- Curated presets for El Salvador destinations and businesses (*Pupusería La Ceiba — Olocuilta*, *Ola Negra Surf & Sunset — El Tunco*, *Finca Miravalle — Ataco*, and *Ruta Volcán Ilamatepec y Centro Histórico*).
- Generates either a **2-host conversational guide** (`Text-to-Dialogue`) or an **expressive solo narration** (`Eleven v4`).
- Optional menu/flyer image upload (supports vision extraction when `OPENAI_API_KEY` or `GEMINI_API_KEY` is configured).
- Optional ambient soundscape layer generated via **ElevenLabs Sound Effects**, paired with a synchronized dual-track mixer (independent voice and ambient volume sliders), MP3 download, and a table QR card preview.

### 3. Doblaje de Reels (Voice-Preserving Clip Dubbing)
- Record a short promotional message directly from the microphone or upload an audio/video file (`mp3`, `wav`, `m4a`, `webm`, `mp4`, `mov`).
- Starts an asynchronous ElevenLabs Dubbing job, tracks progress through a 3-step status view, and presents side-by-side **Original vs. Dubbed** players with download support.

## ElevenLabs Capabilities

| Capability | Model / Endpoint | Fallback Behavior |
| --- | --- | --- |
| Low-latency TTS | `eleven_v4_turbo` | Falls back to `eleven_flash_v2_5`, then `eleven_multilingual_v2` |
| Expressive TTS | `eleven_v4` | Falls back to `eleven_multilingual_v2` |
| Multi-speaker dialogue | `/v1/text-to-dialogue` (`eleven_v4`) | Falls back to sequential per-turn expressive TTS concatenation |
| Speech-to-text | `scribe_v3` (`/v1/speech-to-text`) | Falls back to `scribe_v2`, then `scribe_v1` |
| Realtime STT token | `/v1/single-use-token/realtime_scribe` | Server-side single-use token endpoint |
| Ambient soundscapes | `/v1/sound-generation` | Optional layer; voice output succeeds independently |
| Clip dubbing | `/v1/dubbing` | Async job polling + audio streaming endpoint |

## Brand System

See [BRAND.md](BRAND.md) for the **"Añil, Volcán y Pacífico"** visual identity, El Salvador-inspired color tokens, typography pairing, logo anatomy, and hospitality voice guidelines. Also viewable directly inside the app via the **Identidad** button in the header.

## Project Structure

```text
voz-local/
├── src/
│   ├── app/
│   │   ├── api/
│   │   │   ├── dialogue/route.ts
│   │   │   ├── dubbing/
│   │   │   │   ├── route.ts
│   │   │   │   └── [id]/
│   │   │   │       ├── route.ts
│   │   │   │       └── audio/route.ts
│   │   │   ├── guide-script/route.ts
│   │   │   ├── health/route.ts
│   │   │   ├── scribe-token/route.ts
│   │   │   ├── soundscape/route.ts
│   │   │   ├── stt/route.ts
│   │   │   ├── translate/route.ts
│   │   │   ├── tts/route.ts
│   │   │   └── voices/route.ts
│   │   ├── globals.css
│   │   ├── layout.tsx
│   │   └── page.tsx
│   ├── components/
│   │   ├── AudioGuideTab.tsx
│   │   ├── LiveCounterTab.tsx
│   │   └── ReelDubbingTab.tsx
│   └── lib/
│       ├── audio.ts
│       ├── elevenlabs.ts
│       ├── presets.ts
│       └── translate.ts
├── .env.example
├── next.config.ts
├── package.json
├── postcss.config.mjs
└── tsconfig.json
```

## Quick Start

1. **Install dependencies:**
   ```bash
   npm install
   ```

2. **Configure environment variables:**
   ```bash
   cp .env.example .env.local
   ```
   Add your ElevenLabs API key:
   ```env
   ELEVENLABS_API_KEY=your_elevenlabs_api_key
   ```
   Optional keys:
   - `OPENAI_API_KEY` or `GEMINI_API_KEY`: enables richer hospitality translation and automatic vision extraction from uploaded menu photos.
   - `ELEVENLABS_HOST_VOICE_ID` / `ELEVENLABS_GUEST_VOICE_ID`: override the default voice IDs.

3. **Run the development server:**
   ```bash
   npm run dev
   ```
   Open [http://localhost:3000](http://localhost:3000) in your browser.

## Deploy to Vercel

VozLocal works cleanly on Vercel while keeping the GitHub repository private:

1. Open [vercel.com/new](https://vercel.com/new) and import the `voz-local` repository.
2. Add your environment variables under **Project Settings → Environment Variables**:
   - `ELEVENLABS_API_KEY` *(required)*
   - `OPENAI_API_KEY` or `GEMINI_API_KEY` *(optional — richer translation & menu photo vision)*
   - `RATE_LIMIT_MAX_REQUESTS` *(optional — overrides default per-IP 10-minute window limit)*
3. Click **Deploy**. Vercel provides automatic HTTPS (required for browser microphone recording).

API routes set `maxDuration = 60` for long-form dialogue/dubbing requests, enforce per-IP sliding-window rate limiting (`429`), and validate upload sizes (`4.5 MB` max).

## Scripts

- `npm run dev` — Start the Next.js development server.
- `npm run build` — Build the production bundle.
- `npm run start` — Serve the production build.
- `npm run typecheck` — Run TypeScript type checking (`tsc --noEmit`).
- `npm run lint` — Run ESLint.
