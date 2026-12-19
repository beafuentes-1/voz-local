import type { Metadata } from "next";
import "./globals.css";

export const metadata: Metadata = {
  title: "VozLocal — Puente de voz para El Salvador",
  description:
    "Intérprete de voz en tiempo real, audio-guías multilingües y doblaje de clips para negocios locales y turismo en El Salvador.",
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html lang="es">
      <head>
        <link rel="preconnect" href="https://fonts.googleapis.com" />
        <link
          rel="preconnect"
          href="https://fonts.gstatic.com"
          crossOrigin="anonymous"
        />
        <link
          rel="stylesheet"
          href="https://fonts.googleapis.com/css2?family=Fraunces:opsz,wght@9..144,500;9..144,600;9..144,700&family=JetBrains+Mono:wght@400;500;600&family=Plus+Jakarta+Sans:wght@400;500;600;700&display=swap"
        />
      </head>
      <body className="min-h-screen bg-[#FAF6EE] font-sans text-[#111827] antialiased selection:bg-[#1D3B7A]/15 selection:text-[#122347]">
        {children}
      </body>
    </html>
  );
}
