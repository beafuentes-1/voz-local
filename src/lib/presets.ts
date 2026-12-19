export interface SupportedLanguage {
  code: string;
  label: string;
  nativeLabel: string;
  flag: string;
}

export interface TourismPreset {
  id: string;
  title: string;
  location: string;
  category: string;
  content: string;
  soundscapePrompt: string;
  accentColor: string;
}

export const SUPPORTED_LANGUAGES: SupportedLanguage[] = [
  { code: "es", label: "Español", nativeLabel: "Español", flag: "🇸🇻" },
  { code: "en", label: "Inglés", nativeLabel: "English", flag: "🇺🇸" },
  { code: "fr", label: "Francés", nativeLabel: "Français", flag: "🇫🇷" },
  { code: "de", label: "Alemán", nativeLabel: "Deutsch", flag: "🇩🇪" },
  { code: "pt", label: "Portugués", nativeLabel: "Português", flag: "🇧🇷" },
  { code: "ja", label: "Japonés", nativeLabel: "日本語", flag: "🇯🇵" },
  { code: "it", label: "Italiano", nativeLabel: "Italiano", flag: "🇮🇹" },
];

export const VISITOR_LANGUAGES: SupportedLanguage[] = SUPPORTED_LANGUAGES.filter(
  (lang) => lang.code !== "es",
);

export const EL_SALVADOR_PRESETS: TourismPreset[] = [
  {
    id: "pupuseria-olocuilta",
    title: "Pupusería La Ceiba",
    location: "Olocuilta, La Paz",
    category: "Gastronomía local",
    content: `- Pupusas de arroz recién hechas al comal ($0.75 a $1.25): revuelta, loroco con quesillo, chicharrón y ayote.
- Todas se sirven con curtido de repollo crujiente y salsa roja casera.
- Para tomar: horchata de morro bien fría, fresco de tamarindo y atol de elote por la tarde.
- Ambiente familiar con mesas al aire libre y preparación a la vista.`,
    soundscapePrompt:
      "Warm bustling evening street food patio in Central America, gentle griddle sizzling, soft distant acoustic guitar and relaxed family chatter",
    accentColor: "#EA580C",
  },
  {
    id: "surf-el-tunco",
    title: "Ola Negra Surf & Sunset",
    location: "Playa El Tunco, La Libertad",
    category: "Surf y playa",
    content: `- Clases de surf para principiantes e intermedios ($35 por 90 minutos, incluye tabla y lycra).
- Alquiler de tablas todo el día desde $15; mejor ola temprano (6:30 a.m.) y al atardecer.
- Al terminar: bowl de frutas tropicales, pescado a la plancha y licuado de mango.
- Terraza frente al Pacífico para ver la puesta de sol sobre la piedra emblemática.`,
    soundscapePrompt:
      "Gentle rolling Pacific ocean waves crashing softly on a warm sandy beach at sunset, light tropical breeze and distant seabirds",
    accentColor: "#0D9488",
  },
  {
    id: "cafe-ataco",
    title: "Finca Miravalle — Café de Altura",
    location: "Concepción de Ataco, Ruta de las Flores",
    category: "Café y montaña",
    content: `- Recorrido guiado por cafetales de altura (1,400 msnm) con cata de variedades Pacamara y Bourbon.
- Duración: 1 hora con degustación en V60, prensa francesa y espresso artesanal ($12 por persona).
- Mirador entre pinos y neblina con vista a las montañas de Ahuachapán.
- Bolsas de café recién tostado disponibles para llevar en grano o molido.`,
    soundscapePrompt:
      "Calm misty mountain coffee farm morning, soft birdsong in pine trees, gentle breeze through leaves, quiet ceramic coffee pour",
    accentColor: "#B45309",
  },
  {
    id: "centro-ilamatepec",
    title: "Ruta Volcán Ilamatepec y Centro Histórico",
    location: "Santa Ana y San Salvador",
    category: "Aventura y cultura",
    content: `- Caminata guiada al cráter del volcán Ilamatepec (Santa Ana) para admirar su laguna turquesa.
- Salida 7:30 a.m., dificultad moderada, incluye guía certificado y tiempo para fotografías.
- Recomendación: llevar agua, zapatos con buen agarre y chaqueta ligera para la cima.
- Por la tarde, paseo cultural por el Centro Histórico de San Salvador, bibliotecas y plazas iluminadas.`,
    soundscapePrompt:
      "Soft brisk mountain wind across a volcanic crater overlook, occasional distant birdsong and calm wide open atmosphere",
    accentColor: "#0F766E",
  },
];

export const DEMO_PHRASES: {
  host: string[];
  visitor: Record<string, string[]>;
} = {
  host: [
    "¡Bienvenido! ¿Le gustaría probar nuestras pupusas de arroz con loroco y quesillo?",
    "La clase de surf incluye tabla y dura hora y media; el mejor horario es a las siete de la mañana.",
    "Aceptamos efectivo en dólares y tarjeta. ¿Tiene alguna alergia alimentaria?",
    "El café es cosecha Pacamara de altura, tostado esta semana aquí en Ataco.",
  ],
  visitor: {
    en: [
      "Hi! Which pupusa do you recommend if I'm trying them for the first time?",
      "Is the sunset surf lesson good for complete beginners?",
      "Can I pay with a credit card and take a bag of coffee beans home?",
    ],
    fr: [
      "Bonjour ! Quelle pupusa recommandez-vous pour une première fois ?",
      "Le cours de surf au coucher du soleil convient-il aux débutants ?",
      "Puis-je payer par carte et acheter un sachet de café local ?",
    ],
    de: [
      "Hallo! Welche Pupusa empfehlen Sie, wenn ich sie zum ersten Mal probiere?",
      "Ist der Surfkurs bei Sonnenuntergang auch für Anfänger geeignet?",
      "Kann ich mit Karte zahlen und eine Packung Kaffee mitnehmen?",
    ],
    pt: [
      "Olá! Qual pupusa você recomenda para quem está experimentando pela primeira vez?",
      "A aula de surfe ao pôr do sol é boa para iniciantes?",
      "Posso pagar com cartão e levar um pacote de café daqui?",
    ],
    ja: [
      "こんにちは！初めて食べるならどのププサがおすすめですか？",
      "夕方のサーフィンレッスンは初心者でも大丈夫ですか？",
      "クレジットカードは使えますか？コーヒー豆も買いたいです。",
    ],
    it: [
      "Ciao! Quale pupusa consigliate per chi la prova per la prima volta?",
      "La lezione di surf al tramonto è adatta ai principianti?",
      "Posso pagare con carta e portare a casa una confezione di caffè?",
    ],
  },
};

export function getLanguageByCode(code: string): SupportedLanguage {
  return (
    SUPPORTED_LANGUAGES.find((lang) => lang.code === code) ||
    SUPPORTED_LANGUAGES[0]
  );
}
