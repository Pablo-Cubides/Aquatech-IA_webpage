import { safeJsonLd } from "@/lib/security/safe-json-ld";
import type { Metadata } from "next";
import "./globals.css";
import { Providers } from "../components/auth/Providers";
import {
  SITE_URL,
  DEFAULT_LOCALE,
  DEFAULT_OG_IMAGE,
  DEFAULT_LOGO,
  SOCIAL_PROFILES,
  TWITTER_HANDLE,
} from "@/lib/site-config";
import { Analytics } from "@vercel/analytics/next";
import { spaceGrotesk, notoSans } from "@/lib/fonts";
import { SectionBreadcrumbSchema } from "@/components/seo/SectionBreadcrumbSchema";

export const metadata: Metadata = {
  metadataBase: new URL(SITE_URL),
  // Canonical por defecto (relativo a la URL de cada pagina); las que declaran el suyo lo sobreescriben.
  alternates: { canonical: "./" },
  title: {
    default: "AquatechIA - Inteligencia Artificial + Gestión Ambiental",
    template: "%s | AquatechIA",
  },
  description:
    "Sitio de Pablo Cubides con dos portales independientes, uno de inteligencia artificial y otro de gestión ambiental: herramientas interactivas y guías en español.",
  keywords: [
    "inteligencia artificial",
    "gestión ambiental",
    "sostenibilidad",
    "herramientas IA",
    "tecnología ambiental",
  ],
  authors: [{ name: "AquatechIA" }],
  creator: "AquatechIA",
  publisher: "AquatechIA",
  openGraph: {
    type: "website",
    locale: DEFAULT_LOCALE,
    alternateLocale: ["es_ES", "es_MX", "es_419"],
    url: SITE_URL,
    siteName: "AquatechIA",
    title: "AquatechIA - Inteligencia Artificial + Gestión Ambiental",
    description:
      "Dos portales independientes, de inteligencia artificial y de gestión ambiental: herramientas interactivas y guías en español.",
    images: [
      {
        url: DEFAULT_OG_IMAGE,
        width: 1200,
        height: 630,
        alt: "AquatechIA - IA + Gestión Ambiental",
      },
    ],
  },
  twitter: {
    card: "summary_large_image",
    title: "AquatechIA - IA + Gestión Ambiental",
    description:
      "Dos portales independientes: IA y gestión ambiental. Herramientas interactivas y guías en español.",
    images: [DEFAULT_OG_IMAGE],
    creator: TWITTER_HANDLE,
  },
  robots: {
    index: true,
    follow: true,
    googleBot: {
      index: true,
      follow: true,
      "max-video-preview": -1,
      "max-image-preview": "large",
      "max-snippet": -1,
    },
  },
  verification: {
    google: process.env.NEXT_PUBLIC_GOOGLE_VERIFICATION,
  },
  manifest: "/manifest.json",
};

export const viewport = {
  width: "device-width",
  initialScale: 1,
};

export default function RootLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  const organizationSchema = {
    "@context": "https://schema.org",
    "@type": "Organization",
    name: "AquatechIA",
    url: SITE_URL,
    logo: DEFAULT_LOGO,
    description:
      "Dos portales independientes, de inteligencia artificial y de gestión ambiental: herramientas interactivas y guías en español.",
    sameAs: [...SOCIAL_PROFILES],
    // Sitio personal con dos portales independientes (IA y gestión ambiental).
    founder: { "@type": "Person", name: "Pablo Cubides" },
    knowsAbout: [
      "Inteligencia Artificial",
      "Machine Learning",
      "Gestión Ambiental",
      "Tecnología Sostenible",
    ],
    contactPoint: {
      "@type": "ContactPoint",
      contactType: "customer support",
      email: "contacto@aquatechia.com",
      availableLanguage: "es",
    },
  };

  return (
    <html
      lang="es"
      className={`${spaceGrotesk.variable} ${notoSans.variable}`}
    >
      <head>
        {/* Structured Data - Organization (el WebSite solo se emite en la home: app/page.tsx) */}
        <script
          type="application/ld+json"
          dangerouslySetInnerHTML={{
            __html: safeJsonLd(organizationSchema),
          }}
        />
        {/* DNS Prefetch for performance */}
      </head>
      <body className={notoSans.className}>
        <SectionBreadcrumbSchema />
        <Providers>{children}</Providers>
        <Analytics />
      </body>
    </html>
  );
}
