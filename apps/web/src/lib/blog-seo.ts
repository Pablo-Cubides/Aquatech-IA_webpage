import { countArticleWords } from "@/lib/article-metrics";
import { toPlainText } from "@/lib/text/plain-text";
import { realModifiedDate, toSchemaDateTime } from "@/lib/seo/article-dates";
import { BlogArticle, getAllArticles } from "./blog-articles";
import {
  BlogCategory,
  getCategoryBySlug,
  getCategories,
  LEGACY_CATEGORY_MAP,
} from "./blog-categories";

// Re-export types
export type { BlogArticle, BlogCategory };

// Re-export functions
export {
  getCategories,
  getCategoryBySlug,
  getCategoryCanonicalUrl,
  getCategoryBreadcrumbs,
} from "./blog-categories";

export {
  getArticle,
  getAllArticles,
  generateTOC,
} from "./blog-articles";

/**
 * Mapea categoría de artículo a nueva categoría SEO
 */
const normalizeCategoryText = (value: string) =>
  value
    .normalize("NFD")
    .replace(/[̀-ͯ]/g, "")
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, " ")
    .trim();

// Categorías sueltas (las de los artículos de código y las que llegan por la API) -> categoría SEO del portal.
// El orden importa: la primera regla que coincide gana. Si nada coincide, el artículo cae en la categoría general.
const CATEGORY_RULES: Record<"ia" | "ambiental", Array<{ test: RegExp; slug: string }>> = {
  ia: [
    { test: /llm|lenguaje|nlp|conversacional|chat|asistente/, slug: "modelos-lenguaje-asistentes-llm" },
    { test: /vision|imagen|difusion|generativ|creativ/, slug: "generadores-imagenes-contenido-creativo-ia" },
    { test: /agente|automatiz|productividad|desarrollo web|empresa/, slug: "productividad-automatizacion-ia" },
  ],
  ambiental: [
    { test: /normativ|politica|legisla/, slug: "normatividad-ambiental" },
    { test: /control|tratamiento|contaminacion|hidric|residual/, slug: "control-tratamiento-contaminacion" },
    { test: /comunitari|rural|caso|investigacion/, slug: "gestion-comunitaria-casos-exito-ambientales" },
    { test: /tecnolog|geotecn|software|soluciones|digital|sig|satelit/, slug: "nuevas-tecnologias-ambientales" },
  ],
};
const DEFAULT_CATEGORY: Record<"ia" | "ambiental", string> = {
  ia: "fundamentos-inteligencia-artificial",
  ambiental: "gestion-ambiental-instrumentos",
};

export function mapArticleCategoryToSeoCategory(
  portal: "ia" | "ambiental",
  legacyCategory: string,
): BlogCategory | null {
  const mapping = LEGACY_CATEGORY_MAP[legacyCategory];
  if (mapping && mapping.portal === portal) {
    return getCategoryBySlug(portal, mapping.newSlug);
  }

  const categories = getCategories(portal, true);
  const wanted = normalizeCategoryText(legacyCategory);
  // Slug de la categoría SEO (los artículos de la API ya llegan así), nombre o nombre corto.
  const direct = categories.find(
    (cat) =>
      normalizeCategoryText(cat.slug) === wanted ||
      normalizeCategoryText(cat.name) === wanted ||
      normalizeCategoryText(cat.displayName) === wanted,
  );
  if (direct && !direct.noindex) return direct;

  const rule = CATEGORY_RULES[portal].find((item) => item.test.test(wanted));
  const target = rule ? categories.find((cat) => cat.slug === rule.slug && !cat.noindex) : undefined;
  return target || categories.find((cat) => cat.slug === DEFAULT_CATEGORY[portal]) || null;
}

/**
 * Obtiene artículos por categoría SEO
 */
export async function getArticlesByCategory(
  portal: "ia" | "ambiental",
  categorySlug: string,
): Promise<BlogArticle[]> {
  const category = getCategoryBySlug(portal, categorySlug);

  if (!category) {
    return [];
  }

  const articles = await getAllArticles(portal);

  return articles.filter((article) => {
    const articleCategory = mapArticleCategoryToSeoCategory(
      portal,
      article.category,
    );
    return articleCategory?.slug === categorySlug;
  });
}


/**
 * Genera JSON-LD Schema para artículo de blog
 */
export function generateArticleSchema(
  article: BlogArticle,
  portal: "ia" | "ambiental",
  baseUrl = "https://aquatechia.com",
) {
  const publisherName =
    portal === "ia" ? "AquatechIA - Portal IA" : "AquatechIA - Portal Ambiental";
  const datePublished = toSchemaDateTime(article.date);
  const modifiedRaw = realModifiedDate(article);
  const dateModified = modifiedRaw ? toSchemaDateTime(modifiedRaw) : undefined;

  return {
    "@context": "https://schema.org",
    "@type": "Article",
    headline: article.title,
    description: article.excerpt,
    // Google exige URL absoluta para la imagen del Article.
    image: /^https?:\/\//.test(article.heroImage) ? article.heroImage : `${baseUrl}${article.heroImage.startsWith("/") ? "" : "/"}${article.heroImage}`,
    // VIS-007: fecha-hora con zona (convencion de formato, ver lib/seo/article-dates.ts).
    ...(datePublished ? { datePublished } : {}),
    // Solo si el articulo declara una fecha de modificacion real y no anterior a la de publicacion. Sin respaldo.
    ...(dateModified ? { dateModified } : {}),
    inLanguage: "es",
    author: {
      "@type": "Person",
      name: article.author.name,
      description: article.author.bio,
      url: `${baseUrl}/${portal}/autor`,
    },
    publisher: {
      "@type": "Organization",
      name: publisherName,
      logo: {
        "@type": "ImageObject",
        url: `${baseUrl}/images/logo-aquatech.png`,
      },
    },
    mainEntityOfPage: {
      "@type": "WebPage",
      "@id": `${baseUrl}/${portal}/blog/${article.slug}`,
    },
    articleSection: article.category,
    keywords: article.tags.join(", "),
    wordCount: countArticleWords(article.content), // palabras reales del texto, no readTime × 200
    // VIS-005: `citation` solo desde las referencias reales del artículo; sin ellas no se emite.
    ...(article.references?.length
      ? {
          citation: article.references.map((reference) => ({
            "@type": "CreativeWork",
            name: reference.title,
            url: reference.url,
          })),
        }
      : {}),
  };
}

/**
 * Preguntas frecuentes de un articulo: la seccion "Preguntas frecuentes" con subtitulos "### pregunta?" y su respuesta.
 * Se usa para el schema FAQPage (lo que Google muestra como desplegable y lo que citan los asistentes de IA).
 */
export function extractFaqs(article: BlogArticle): Array<{ question: string; answer: string }> {
  const section = article.content.sections.find((item) => /preguntas\s+frecuentes|faq/i.test(item.title));
  if (!section) return [];
  const faqs: Array<{ question: string; answer: string }> = [];
  const plain = (text: string) => toPlainText(text);
  for (const sub of section.subsections || []) {
    if (/\?\s*$/.test(sub.title) && plain(sub.content)) faqs.push({ question: plain(sub.title), answer: plain(sub.content) });
  }
  if (faqs.length) return faqs;
  const lines = section.content.split("\n");
  let question = "";
  let answer: string[] = [];
  const flush = () => {
    if (question && plain(answer.join(" "))) faqs.push({ question, answer: plain(answer.join(" ")) });
    question = "";
    answer = [];
  };
  for (const line of lines) {
    const heading = line.match(/^#{3,4}\s+(.+\?)\s*$/);
    if (heading) {
      flush();
      question = plain(heading[1]);
    } else if (question) answer.push(line);
  }
  flush();
  return faqs;
}

export function generateFaqSchema(faqs: Array<{ question: string; answer: string }>) {
  return {
    "@context": "https://schema.org",
    "@type": "FAQPage",
    mainEntity: faqs.map((faq) => ({ "@type": "Question", name: faq.question, acceptedAnswer: { "@type": "Answer", text: faq.answer } })),
  };
}

/**
 * Genera JSON-LD Schema para página de categoría
 */
export function generateCategorySchema(
  category: BlogCategory,
  portal: "ia" | "ambiental",
  articles: BlogArticle[],
  baseUrl = "https://aquatechia.com",
) {
  const portalName =
    portal === "ia" ? "AquatechIA - Portal IA" : "AquatechIA - Portal Ambiental";

  return {
    "@context": "https://schema.org",
    "@type": "CollectionPage",
    name: category.metaTitle,
    description: category.metaDescription,
    url: `${baseUrl}/${portal}/categoria/${category.slug}`,
    mainEntity: {
      "@type": "ItemList",
      name: category.name,
      description: category.description,
      numberOfItems: articles.length,
      itemListElement: articles.slice(0, 10).map((article, index) => ({
        "@type": "ListItem",
        position: index + 1,
        item: {
          "@type": "Article",
          headline: article.title,
          url: `${baseUrl}/${portal}/blog/${article.slug}`,
          ...(toSchemaDateTime(article.date) ? { datePublished: toSchemaDateTime(article.date) } : {}),
          author: {
            "@type": "Person",
            name: article.author.name,
          },
        },
      })),
    },
    publisher: {
      "@type": "Organization",
      name: portalName,
    },
  };
}

/**
 * Genera JSON-LD BreadcrumbList
 */
export function generateBreadcrumbSchema(
  breadcrumbs: Array<{ name: string; url: string }>,
) {
  return {
    "@context": "https://schema.org",
    "@type": "BreadcrumbList",
    itemListElement: breadcrumbs.map((crumb, index) => ({
      "@type": "ListItem",
      position: index + 1,
      name: crumb.name,
      item: crumb.url,
    })),
  };
}

/**
 * Obtiene todos los slugs de categorías para generateStaticParams
 */
export function getAllCategorySlugs(
  portal: "ia" | "ambiental",
  includeHidden = true,
): string[] {
  const categories = getCategories(portal, includeHidden);
  return categories.map((cat) => cat.slug);
}

/**
 * Obtiene todos los slugs de artículos para sitemap y generateStaticParams
 */
export async function getAllArticleSlugs(portal: "ia" | "ambiental"): Promise<string[]> {
  const articles = await getAllArticles(portal);
  return articles.map((a) => a.slug);
}


/**
 * Genera URL canónica para artículo
 */
export function getArticleCanonicalUrl(
  portal: "ia" | "ambiental",
  slug: string,
  baseUrl = "https://aquatechia.com",
): string {
  return `${baseUrl}/${portal}/blog/${slug}`;
}

/**
 * Genera breadcrumbs para artículo
 */
export function getArticleBreadcrumbs(
  portal: "ia" | "ambiental",
  article: BlogArticle,
  baseUrl = "https://aquatechia.com",
) {
  const category = mapArticleCategoryToSeoCategory(portal, article.category);

  const breadcrumbs = [
    { name: "Inicio", url: `${baseUrl}/${portal}` },
    { name: "Blog", url: `${baseUrl}/${portal}/blog` },
  ];

  if (category) {
    breadcrumbs.push({
      name: category.displayName,
      url: `${baseUrl}/${portal}/categoria/${category.slug}`,
    });
  }

  breadcrumbs.push({
    name: article.title.length > 50 ? article.title.slice(0, 47) + "..." : article.title,
    url: `${baseUrl}/${portal}/blog/${article.slug}`,
  });

  return breadcrumbs;
}
