import type { Metadata } from "next";
import HeaderIA from "../../../components/nav/HeaderIA";
import FooterIA from "../../../components/nav/FooterIA";
import { SITE_URL, DEFAULT_LOCALE, TWITTER_HANDLE } from "@/lib/site-config";

export const metadata: Metadata = {
  title: "Portal de Inteligencia Artificial | Modelos, Herramientas y Blog",
  description:
    "Explora modelos generativos, visualizaciones y herramientas prácticas de inteligencia artificial aplicadas al agua y ambiente. Herramientas, blog y recursos especializados para profesionales.",
  keywords: [
    "inteligencia artificial",
    "IA",
    "agua",
    "ambiente",
    "machine learning",
    "modelos generativos",
    "LLM",
    "sostenibilidad",
    "tecnología ambiental",
    "IA educativa",
  ],
  openGraph: {
    title: "Portal IA | Inteligencia Artificial | AquatechIA",
    description:
      "Modelos generativos e inteligencia artificial para la vida diaria y la sostenibilidad",
    type: "website",
    locale: DEFAULT_LOCALE,
    url: `${SITE_URL}/ia`,
    siteName: "AquatechIA",
    images: [
      {
        url: `${SITE_URL}/images/og-image-ia.jpg`,
        width: 1200,
        height: 630,
        alt: "Portal IA - Inteligencia Artificial con AquatechIA",
      },
    ],
  },
  twitter: {
    card: "summary_large_image",
    title: "Portal IA | AquatechIA",
    description: "Inteligencia Artificial aplicada al agua y ambiente",
    images: [`${SITE_URL}/images/og-image-ia.jpg`],
    creator: TWITTER_HANDLE,
  },
};

export default function IALayout({ children }: { children: React.ReactNode }) {
  return (
    <div
      className="min-h-screen flex flex-col bg-black text-white"
      style={
        {
          fontFamily: "var(--font-noto), 'Noto Sans', sans-serif",
          "--primary-cyan": "#00efff",
          "--text-primary": "#ffffff",
          "--text-secondary": "#cccccc",
          "--dark-bg": "#0B0F19",
        } as React.CSSProperties
      }
    >
      <a
        href="#contenido-principal"
        className="sr-only focus:not-sr-only focus:absolute focus:left-4 focus:top-4 focus:z-[100] focus:rounded-md focus:bg-white focus:px-4 focus:py-2 focus:text-sm focus:font-bold focus:text-slate-900 focus:shadow-lg"
      >
        Saltar al contenido
      </a>
      <HeaderIA />
      <main id="contenido-principal" tabIndex={-1} className="flex-grow focus:outline-none">
        {children}
      </main>
      <FooterIA />
    </div>
  );
}
