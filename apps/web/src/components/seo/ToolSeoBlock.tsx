/**
 * Bloque SEO de una herramienta, renderizado en el servidor (visible sin JavaScript).
 *
 * Las herramientas son paginas cliente interactivas con muy poco texto: Google y los asistentes de IA no tenian que
 * leer ni citar. Este bloque agrega, desde el registro de herramientas y la guia de la herramienta (guides-data):
 * una explicacion de que es y como funciona, preguntas frecuentes, y el schema WebApplication + FAQPage + BreadcrumbList.
 */

import { safeJsonLd } from "@/lib/security/safe-json-ld";
import React from "react";
import { getToolBySlug } from "@/lib/services/tools-registry";
import { getStaticArticles } from "@/lib/blog-articles";
import { guidesData } from "@/lib/guides-data";
import { SITE_URL, DEFAULT_LOGO } from "@/lib/site-config";
import { inlineMarkdownToHtml } from "@/lib/text/plain-text";
import { buildToolFaqs } from "@/lib/seo/tool-faqs";
import { TOOL_PUBLISHED } from "@/lib/seo/tool-dates";

type Portal = "ia" | "ambiental";

export type ToolRelatedLink = { href: string; label: string };

/** Máximo de artículos relacionados por herramienta (RED-009 C5.3). */
export const MAX_RELATED_ARTICLES = 3;

/**
 * Enlaces a los artículos de `tool.relatedArticles`, resueltos contra el registro de artículos del portal (titulo y URL salen
 * del articulo, asi que no se desincronizan). Un slug que no existe o que fue retirado no genera enlace.
 */
export function resolveRelatedArticles(slugs: string[] | undefined, portal: Portal): ToolRelatedLink[] {
  if (!slugs?.length) return [];
  const articles = getStaticArticles(portal);
  const links: ToolRelatedLink[] = [];
  for (const slug of slugs.slice(0, MAX_RELATED_ARTICLES)) {
    const article = articles.find((a) => a.slug === slug);
    if (article) links.push({ href: `/${portal}/blog/${article.slug}`, label: article.title });
  }
  return links;
}

export default function ToolSeoBlock({
  slug,
  portal,
  related,
  featureList,
}: {
  slug: string;
  portal: Portal;
  related?: ToolRelatedLink[];
  /** Funciones de la herramienta para el WebApplication (unico WebApplication de la pagina). */
  featureList?: string[];
}) {
  const tool = getToolBySlug(slug, portal);
  if (!tool) return null;
  const guide = guidesData[slug];
  const url = `${SITE_URL}${tool.url}`;
  const portalName = portal === "ia" ? "Portal IA" : "Portal Ambiental";
  // Colores por portal: el bloque se pinta sobre el fondo del portal (oscuro en IA, blanco en Ambiental).
  const tone =
    portal === "ia"
      ? {
          body: "text-gray-300",
          heading: "text-white",
          link: "text-cyan-400 underline hover:text-cyan-300",
          guide: "[&_a]:text-cyan-400 [&_a]:underline [&_a:hover]:text-cyan-300",
        }
      : {
          body: "text-gray-700",
          heading: "text-slate-900",
          link: "text-[#0077B6] underline hover:text-[#005a8d]",
          guide: "[&_a]:text-[#0077B6] [&_a]:underline [&_a:hover]:text-[#005a8d]",
        };

  const faqs = buildToolFaqs(tool, portal);
  const relatedLinks = related ?? resolveRelatedArticles(tool.relatedArticles, portal);

  const webApp = {
    "@context": "https://schema.org",
    "@type": "WebApplication",
    name: tool.name,
    description: tool.seo.description,
    url,
    applicationCategory: portal === "ia" ? "EducationalApplication" : "EnvironmentalApplication",
    operatingSystem: "Web",
    inLanguage: "es",
    isAccessibleForFree: true,
    ...(TOOL_PUBLISHED[slug] ? { datePublished: TOOL_PUBLISHED[slug] } : {}),
    ...(featureList?.length ? { featureList } : {}),
    offers: { "@type": "Offer", price: "0", priceCurrency: "USD" },
    publisher: { "@type": "Organization", name: "AquatechIA", url: SITE_URL, logo: { "@type": "ImageObject", url: DEFAULT_LOGO } },
  };
  const faqSchema = {
    "@context": "https://schema.org",
    "@type": "FAQPage",
    mainEntity: faqs.map((faq) => ({ "@type": "Question", name: faq.question, acceptedAnswer: { "@type": "Answer", text: faq.answer } })),
  };
  const breadcrumb = {
    "@context": "https://schema.org",
    "@type": "BreadcrumbList",
    itemListElement: [
      { "@type": "ListItem", position: 1, name: "Inicio", item: SITE_URL },
      { "@type": "ListItem", position: 2, name: portalName, item: `${SITE_URL}/${portal}` },
      { "@type": "ListItem", position: 3, name: "Herramientas", item: `${SITE_URL}/${portal}/herramientas` },
      { "@type": "ListItem", position: 4, name: tool.name, item: url },
    ],
  };

  return (
    <section aria-labelledby={`sobre-${slug}`} className={`mx-auto max-w-4xl px-4 py-12 ${tone.body}`}>
      <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: safeJsonLd(webApp) }} />
      <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: safeJsonLd(faqSchema) }} />
      <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: safeJsonLd(breadcrumb) }} />
      <h2 id={`sobre-${slug}`} className={`text-2xl font-bold ${tone.heading}`}>
        Sobre {tool.name}
      </h2>
      <p className="mt-3 leading-relaxed">{tool.description}</p>

      {guide?.sections?.map((section) => (
        <div key={section.title} className="mt-8">
          <h3 className={`text-xl font-semibold ${tone.heading}`}>{section.title}</h3>
          <div className={`mt-2 leading-relaxed ${tone.guide}`} dangerouslySetInnerHTML={{ __html: inlineMarkdownToHtml(section.content) }} />
        </div>
      ))}

      <h2 className={`mt-12 text-2xl font-bold ${tone.heading}`}>Preguntas frecuentes</h2>
      <div className="mt-4 space-y-5">
        {faqs.map((faq) => (
          <div key={faq.question}>
            <h3 className={`text-lg font-semibold ${tone.heading}`}>{faq.question}</h3>
            <p className="mt-1 leading-relaxed">{faq.answer}</p>
          </div>
        ))}
      </div>

      {relatedLinks.length ? (
        <>
          <h2 className={`mt-12 text-2xl font-bold ${tone.heading}`}>Artículos relacionados</h2>
          <ul className="mt-4 list-disc space-y-2 pl-5">
            {relatedLinks.map((link) => (
              <li key={link.href}>
                <a href={link.href} className={tone.link}>
                  {link.label}
                </a>
              </li>
            ))}
          </ul>
        </>
      ) : null}
    </section>
  );
}
