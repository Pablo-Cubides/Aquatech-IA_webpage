import type { Metadata } from "next";
import React from "react";
import {
  ToolStructuredData,
  BreadcrumbStructuredData,
} from "@/components/seo/StructuredData";
import ToolSeoBlock from "@/components/seo/ToolSeoBlock";

const baseUrl = (process.env.NEXT_PUBLIC_BASE_URL || "https://aquatechia.com").trim().replace(/\/+$/, "");
const canonicalUrl = `${baseUrl}/ia/herramientas/modelos-tendencia`;

export const metadata: Metadata = {
  title: "Modelos de IA en tendencia: Hugging Face | AquatechIA",
  description:
    "Modelos de IA en tendencia en Hugging Face esta semana o este mes, con filtros por categoría (texto, imagen, voz y más). Popularidad no es calidad.",
  keywords: [
    "modelos de IA",
    "Hugging Face",
    "trending models",
    "machine learning",
    "deep learning",
    "transformers",
    "text-generation",
    "image-generation",
    "LLM",
    "inteligencia artificial",
    "AquatechIA",
  ],
  openGraph: {
    title: "Modelos de IA en Tendencia | AquatechIA",
    description:
      "Los modelos de IA en tendencia en Hugging Face, con likes y descargas, y el puntaje de tendencia en la vista semanal. Popularidad no es calidad.",
    type: "website",
    locale: "es_ES",
    url: canonicalUrl,
    siteName: "AquatechIA",
    images: [
      {
        url: `${baseUrl}/images/og/modelos-tendencia.jpg`,
        width: 1200,
        height: 630,
        alt: "Modelos de IA en Tendencia - Hugging Face Explorer",
      },
    ],
  },
  twitter: {
    card: "summary_large_image",
    title: "Modelos de IA en Tendencia | AquatechIA",
    description:
      "Los modelos de IA en tendencia en Hugging Face, por semana o por mes",
    images: [`${baseUrl}/images/og/modelos-tendencia.jpg`],
  },
  alternates: {
    canonical: canonicalUrl,
  },
  robots: {
    index: true,
    follow: true,
  },
};

export default function ModelosTendenciaLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  return (
    <>
      <ToolStructuredData
        name="Modelos de IA en Tendencia"
        description="Modelos de IA en tendencia en Hugging Face esta semana o este mes: likes, descargas y categoría, con filtros. Datos que se actualizan cada hora aproximadamente (a veces con más retraso)."
        url={canonicalUrl}
        keywords={[
          "Hugging Face",
          "modelos IA",
          "machine learning",
          "trending",
          "transformers",
        ]}
      />
      <BreadcrumbStructuredData
        items={[
          { name: "Inicio", url: `${baseUrl}/ia` },
          { name: "Herramientas", url: `${baseUrl}/ia/herramientas` },
          { name: "Modelos en Tendencia", url: canonicalUrl },
        ]}
      />
      {children}
      <ToolSeoBlock slug="modelos-tendencia" portal="ia" />
    </>
  );
}
