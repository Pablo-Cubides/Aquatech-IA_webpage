import type { MetadataRoute } from "next";
import { getToolsByPortal } from "@/lib/services/tools-registry";
import { getCategories } from "@/lib/blog-seo";
import { getArticlesForIndexing } from "@/lib/articles-for-indexing";
import { SITE_URL } from "@/lib/site-config";
import { realModifiedDate, toSchemaDateTime } from "@/lib/seo/article-dates";

/**
 * Entradas del sitemap. Las sirve app/seo/sitemap/route.ts (un route handler, NO sitemap.ts) y /sitemap.xml se
 * reescribe a esa ruta en next.config.mjs: ver el encabezado de ese archivo.
 */
export async function buildSitemapEntries(): Promise<MetadataRoute.Sitemap> {
  const baseUrl = SITE_URL;
  // lastmod solo donde es real: los articulos usan su fecha; el resto lo omite (antes todo decia "ahora" y Google lo ignoraba).
  const realDate = (value?: string) => {
    // Misma convencion que el JSON-LD (lib/seo/article-dates.ts): un dia suelto es la medianoche de Colombia.
    const stamp = toSchemaDateTime(value);
    const parsed = stamp ? new Date(stamp) : null;
    return parsed && !Number.isNaN(parsed.getTime()) ? parsed : undefined;
  };
  // Ultima modificacion real si el articulo la declara; si no, la fecha de publicacion (nunca una fecha mas reciente que las conocidas).
  const articleLastMod = (article: { date: string; dateModified?: string | null }) =>
    realDate(realModifiedDate(article) ?? article.date);

  // Get tools for both portals
  const iaTools = getToolsByPortal("ia");
  const ambientalTools = getToolsByPortal("ambiental");

  // Get blog categories and articles
  const iaCategories = getCategories("ia");
  const ambientalCategories = getCategories("ambiental");
  const iaArticles = await getArticlesForIndexing("ia");
  const ambientalArticles = await getArticlesForIndexing("ambiental");


  // Main pages
  const mainPages: MetadataRoute.Sitemap = [
    {
      url: baseUrl,
      changeFrequency: "daily",
      priority: 1.0,
    },
    {
      url: `${baseUrl}/faq`,
      changeFrequency: "monthly",
      priority: 0.5,
    },
    {
      url: `${baseUrl}/soporte`,
      changeFrequency: "monthly",
      priority: 0.5,
    },
    {
      url: `${baseUrl}/links`,
      changeFrequency: "weekly",
      priority: 0.8,
    },
  ];

  // Guides & Technical Manuals
  const guidePages: MetadataRoute.Sitemap = [
    {
      url: `${baseUrl}/guia`,
      changeFrequency: "weekly",
      priority: 0.8,
    },
  ];

  // IA Portal pages
  const iaPages: MetadataRoute.Sitemap = [
    {
      url: `${baseUrl}/ia`,
      changeFrequency: "daily",
      priority: 0.9,
    },
    {
      url: `${baseUrl}/ia/nosotros`,
      changeFrequency: "monthly",
      priority: 0.7,
    },
    {
      url: `${baseUrl}/ia/blog`,
      changeFrequency: "weekly",
      priority: 0.8,
    },
    {
      url: `${baseUrl}/ia/herramientas`,
      changeFrequency: "weekly",
      priority: 0.8,
    },
    {
      url: `${baseUrl}/ia/autor`,
      changeFrequency: "monthly",
      priority: 0.6,
    },
    {
      url: `${baseUrl}/ia/terms`,
      changeFrequency: "monthly",
      priority: 0.3,
    },
    {
      url: `${baseUrl}/ia/privacy`,
      changeFrequency: "monthly",
      priority: 0.3,
    },
    {
      url: `${baseUrl}/ia/coach-salud`,
      changeFrequency: "monthly",
      priority: 0.5,
    },
    {
      url: `${baseUrl}/ia/coach-salud/privacidad`,
      changeFrequency: "monthly",
      priority: 0.4,
    },
    {
      url: `${baseUrl}/ia/coach-salud/terminos`,
      changeFrequency: "monthly",
      priority: 0.4,
    },
  ];

  // IA Tools pages
  const iaToolsPages: MetadataRoute.Sitemap = iaTools.map((tool) => ({
    url: `${baseUrl}/ia/herramientas/${tool.slug}`,
    changeFrequency: "weekly" as const,
    priority: 0.7,
  }));

  // IA Blog Category pages (excluding noindex categories)
  const iaCategoryPages: MetadataRoute.Sitemap = iaCategories
    .filter((cat) => !cat.noindex)
    .map((category) => ({
      url: `${baseUrl}/ia/categoria/${category.slug}`,
      changeFrequency: "weekly" as const,
      priority: 0.75,
    }));

  // IA Blog Article pages
  const iaArticlePages: MetadataRoute.Sitemap = iaArticles.map((article) => ({
    url: `${baseUrl}/ia/blog/${article.slug}`,
    lastModified: articleLastMod(article),
    changeFrequency: "monthly" as const,
    priority: 0.7,
  }));

  // Environmental Portal pages
  const ambientalPages: MetadataRoute.Sitemap = [
    {
      url: `${baseUrl}/ambiental`,
      changeFrequency: "daily",
      priority: 0.9,
    },
    {
      url: `${baseUrl}/ambiental/nosotros`,
      changeFrequency: "monthly",
      priority: 0.7,
    },
    {
      url: `${baseUrl}/ambiental/blog`,
      changeFrequency: "weekly",
      priority: 0.8,
    },
    {
      url: `${baseUrl}/ambiental/herramientas`,
      changeFrequency: "weekly",
      priority: 0.8,
    },
    {
      url: `${baseUrl}/ambiental/productos`,
      changeFrequency: "weekly",
      priority: 0.8,
    },
    {
      url: `${baseUrl}/ambiental/autor`,
      changeFrequency: "monthly",
      priority: 0.6,
    },
    {
      url: `${baseUrl}/ambiental/terms`,
      changeFrequency: "monthly",
      priority: 0.3,
    },
    {
      url: `${baseUrl}/ambiental/privacy`,
      changeFrequency: "monthly",
      priority: 0.3,
    },
  ];

  // Environmental Tools pages (including matrix generator subroutes, excluding builder 404 and duplicate)
  const ambientalToolsPages: MetadataRoute.Sitemap = [
    ...ambientalTools.map((tool) => ({
      url: `${baseUrl}/ambiental/herramientas/${tool.slug}`,
      changeFrequency: "weekly" as const,
      priority: 0.7,
    })),
    {
      url: `${baseUrl}/ambiental/herramientas/generador-matrices/matrices`,
      changeFrequency: "monthly",
      priority: 0.6,
    },
    // Paginas de metodologia (formula, pasos, referencias): /matrices/[type] solo acepta estos tres ids.
    ...["leopold", "conesa", "battelle"].map((type) => ({
      url: `${baseUrl}/ambiental/herramientas/generador-matrices/matrices/${type}`,
      changeFrequency: "monthly" as const,
      priority: 0.6,
    })),
    {
      url: `${baseUrl}/ambiental/herramientas/generador-matrices/selector`,
      changeFrequency: "monthly",
      priority: 0.6,
    },
    {
      url: `${baseUrl}/ambiental/herramientas/generador-matrices/faq`,
      changeFrequency: "monthly",
      priority: 0.5,
    },
  ];

  // Ambiental Blog Category pages (excluding noindex categories)
  const ambientalCategoryPages: MetadataRoute.Sitemap = ambientalCategories
    .filter((cat) => !cat.noindex)
    .map((category) => ({
      url: `${baseUrl}/ambiental/categoria/${category.slug}`,
      changeFrequency: "weekly" as const,
      priority: 0.75,
    }));

  // Ambiental Blog Article pages
  const ambientalArticlePages: MetadataRoute.Sitemap = ambientalArticles.map(
    (article) => ({
      url: `${baseUrl}/ambiental/blog/${article.slug}`,
      lastModified: articleLastMod(article),
      changeFrequency: "monthly" as const,
      priority: 0.7,
    }),
  );

  return [
    ...mainPages,
    ...guidePages,
    ...iaPages,
    ...iaToolsPages,
    ...iaCategoryPages,
    ...iaArticlePages,
    ...ambientalPages,
    ...ambientalToolsPages,
    ...ambientalCategoryPages,
    ...ambientalArticlePages,
  ];
}

const XML_ESCAPES: Record<string, string> = { "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&apos;" };
const escapeXml = (value: string) => value.replace(/[&<>"']/g, (char) => XML_ESCAPES[char]);

/** Mismo formato que genera Next para sitemap.ts (loc, lastmod ISO, changefreq, priority), sin alternates ni imagenes: este sitio no los usa. */
export function renderSitemapXml(entries: MetadataRoute.Sitemap): string {
  const lines = ['<?xml version="1.0" encoding="UTF-8"?>', '<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">'];
  for (const entry of entries) {
    lines.push("<url>", `<loc>${escapeXml(entry.url)}</loc>`);
    if (entry.lastModified) {
      const date = new Date(entry.lastModified);
      if (!Number.isNaN(date.getTime())) lines.push(`<lastmod>${date.toISOString()}</lastmod>`);
    }
    if (entry.changeFrequency) lines.push(`<changefreq>${entry.changeFrequency}</changefreq>`);
    if (typeof entry.priority === "number") lines.push(`<priority>${entry.priority}</priority>`);
    lines.push("</url>");
  }
  lines.push("</urlset>", "");
  return lines.join("\n");
}
