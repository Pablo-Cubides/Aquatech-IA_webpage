import React from "react";
import { Metadata } from "next";
import HeaderAmbiental from "@/components/nav/HeaderAmbiental";
import FooterAmbiental from "@/components/nav/FooterAmbiental";
import { SITE_URL, DEFAULT_LOCALE, TWITTER_HANDLE } from "@/lib/site-config";

export const metadata: Metadata = {
  title: "Gestión ambiental: normas, mapas y herramientas",
  description:
    "Herramientas de gestión ambiental: normas, mapas interactivos, análisis de impacto y monitoreo de agua, aire, residuos y vertimientos.",
  keywords: [
    "gestión ambiental",
    "normativa ambiental",
    "sostenibilidad",
    "herramientas ambientales",
    "mapas ambientales",
    "evaluación ambiental",
    "calidad del agua",
    "calidad del aire",
    "residuos sólidos",
    "tecnología ambiental",
  ],
  openGraph: {
    title: "Portal Ambiental | AquatechIA",
    description:
      "Herramientas, normas y recursos para gestión ambiental sostenible. Mapas, análisis y soluciones.",
    type: "website",
    locale: DEFAULT_LOCALE,
    url: `${SITE_URL}/ambiental`,
    siteName: "AquatechIA",
    images: [
      {
        url: `${SITE_URL}/images/og-image-ambiental.jpg`,
        width: 1200,
        height: 630,
        alt: "Portal Ambiental - Gestión Sostenible con AquatechIA",
      },
    ],
  },
  twitter: {
    card: "summary_large_image",
    title: "Portal Ambiental | AquatechIA",
    description: "Gestión ambiental sostenible con herramientas innovadoras",
    images: [`${SITE_URL}/images/og-image-ambiental.jpg`],
    creator: TWITTER_HANDLE,
  },
};

export default function AmbientalLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  return (
    <div
      className="theme-ambiental min-h-screen flex flex-col bg-white text-black"
      style={
        {
          fontFamily: "var(--font-noto)",
          "--primary-blue": "#0077B6",
          "--success-green": "#10B981",
          "--text-primary": "#000000",
          "--text-secondary": "#666666",
          "--light-bg": "#ffffff",
        } as React.CSSProperties
      }
    >
      <a
        href="#contenido-principal"
        className="sr-only focus:not-sr-only focus:absolute focus:left-4 focus:top-4 focus:z-[100] focus:rounded-md focus:bg-white focus:px-4 focus:py-2 focus:text-sm focus:font-bold focus:text-slate-900 focus:shadow-lg"
      >
        Saltar al contenido
      </a>
      <HeaderAmbiental />
      <main id="contenido-principal" tabIndex={-1} className="flex-grow focus:outline-none">
        {children}
      </main>
      <FooterAmbiental />
    </div>
  );
}
