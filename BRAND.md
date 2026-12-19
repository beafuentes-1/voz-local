# VozLocal Brand System — *"Añil, Volcán y Pacífico"*

VozLocal's visual identity draws from contemporary Salvadoran craft, geology, and coastal hospitality — avoiding clichés in favor of warm editorial polish designed for real-world counters, tablets, and QR table tents.

## Cultural Inspiration

- **Añil Salvadoreño (Suchitoto indigo dye):** Deep artisanal blues anchoring the brand mark, hero banner, primary actions, and audio mixer console.
- **Turquesa Ilamatepec (Crater lake & Pacific surf):** Crisp turquoise representing active soundwaves, live connection states, and voice clarity.
- **Atardecer Pacífico & Maquilishuat:** Warm terracotta-coral used sparingly for the visitor speaker deck, active recording pulses, and clip dubbing actions.
- **Café de Altura (Ataco & Apaneca):** Warm gold accents highlighting cultural details and status notices.
- **Pergamino & Basalto:** Sunlit parchment backgrounds paired with volcanic stone ink for effortless readability in bright cafés, beach terraces, and street-food patios.

## Color Palette

| Token | Name | Hex | Role |
| --- | --- | --- | --- |
| `--sv-anil-deep` | Añil Profundo | `#122347` | Hero background, studio mixer, primary dark button fills |
| `--sv-anil` | Añil Salvadoreño | `#1D3B7A` | Active navigation, host deck accents, focus rings |
| `--sv-anil-soft` | Añil Claro | `#EBF0FA` | Subtle tint for host pills, badges, and transcripts |
| `--sv-crater` | Turquesa Ilamatepec | `#0D9488` | Active audio states, live indicators, brand highlights |
| `--sv-crater-bright` | Turquesa Vivo | `#14B8A6` | Equalizer bars, dark-surface play buttons, waveform arcs |
| `--sv-sunset` | Atardecer Pacífico | `#D95338` | Visitor deck, recording pulse ripple, dubbing CTA |
| `--sv-cafe-oro` | Café de Altura | `#B8732A` | Cultural badges, subtle craft stripe, warning states |
| `--sv-pergamino` | Pergamino | `#FAF6EE` | Main application canvas |
| `--sv-arena` | Arena Volcánica | `#F2EAE0` | Secondary cards, subtle pills, table-tent backdrop |
| `--sv-borde` | Piedra Clara | `#E5DACB` | Hairline borders and card dividers |
| `--sv-basalto` | Basalto | `#111827` | High-contrast body copy and translated subtitles |

## Typography

| Role | Family | Usage |
| --- | --- | --- |
| Display | **Fraunces** (`500–700`) | Wordmark, hero headline, card headings, large counter-readable translations |
| Body / UI | **Plus Jakarta Sans** (`400–700`) | Controls, forms, presets, descriptions, buttons |
| Telemetry | **JetBrains Mono** (`400–600`) | Latency readouts, model identifiers, hex color tokens |

## Brand Mark & Graphic Elements

- **Favicon & Mark (`src/app/icon.svg`, `src/components/BrandMark.tsx`):** Twin volcanic ridges (*Ilamatepec & Izalco*) anchored on a Pacific horizon line, topped with centered acoustic waveform bars and dual turquoise/terracotta arcs.
- **Topographic Backdrop (`TopographicBackdrop`):** Subtle elevation contour lines (`6–9%` opacity) layered behind dark Añil surfaces (hero banner, audio mixer console, and brand modal dark preview).
- **Woven Craft Divider (`AnilWovenDivider`):** A crisp `6px` repeating stripe referencing Suchitoto indigo textiles and La Palma folk palettes — placed at the very top edge of the app and atop QR table tent previews.

## Motion & Micro-interactions

- **`.mic-ripple`:** Soft terracotta ring pulse during live microphone capture.
- **`.eq-bar`:** Staggered acoustic bar animation during recording and active playback.
- **`.fade-up`:** Gentle vertical entrance (`350ms cubic-bezier(0.22, 1, 0.36, 1)`) when switching modules or adding new bilingual conversation turns.
- **`.sv-slider`:** Custom studio track sliders for independent voice and ambient soundscape mixing.

## Voice & Tone (Spanish UI)

- **Warm & face-to-face:** Clear hospitality phrasing designed to be read aloud or tilted toward a visitor across a counter.
- **Culturally faithful:** Always preserve authentic Salvadoran dishes and landmarks (*pupusas*, *loroco*, *curtido*, *horchata de morro*, *El Tunco*, *Olocuilta*, *Ataco*, *Suchitoto*, *Ilamatepec*).
- **Interactive brand kit:** Open **Identidad** in the app header or footer to preview logo lockups, click-to-copy hex swatches, typography specimens, and tone principles.
