/**
 * Superficies para máquinas (SPEC-213 T024, informe AUD-001): artículos retirados, wordCount real, una sola política de
 * tiempo de lectura y categoría legible.
 */
import { describe, expect, it, vi } from "vitest";

const db = vi.hoisted(() => ({ rows: [] as unknown[] }));
vi.mock("@/lib/services/blog-store", () => ({
  getStoredArticlesStrict: async () => db.rows,
  getStoredArticles: async () => db.rows,
  getStoredArticlesSync: () => db.rows,
}));
vi.mock("@/lib/observability/degradation", () => ({ reportDegradation: vi.fn() }));

import { getAllArticles, getAllArticlesStrict, getArticle } from "@/lib/blog-articles";
import { countArticleWords, readTimeFromContent } from "@/lib/article-metrics";
import { generateArticleSchema } from "@/lib/blog-seo";
import { categoryLabel, mapArticleCategoryToSeoCategory } from "@/lib/blog-categories";
import { renderArticle } from "@/lib/seo/llms";

const words = (count: number) => Array.from({ length: count }, (_, index) => `palabra${index}`).join(" ");
const row = (slug: string, over: Record<string, unknown> = {}) => ({
  id: slug, portal: "ia", slug, title: `Articulo ${slug}`, category: "Test", date: "2026-03-01", readTime: 14,
  excerpt: "Resumen", heroImage: "/x.jpg", author: { name: "Autor", avatar: "/a.png" },
  content: { introduction: words(300), sections: [] }, tags: ["a", "b", "c"], status: "PUBLISHED", source: "AGENT",
  publishedAt: "2026-03-01T00:00:00.000Z", createdAt: "2026-03-01T00:00:00.000Z", updatedAt: "2026-03-01T00:00:00.000Z", ...over,
});

describe("artículos retirados", () => {
  const retiredSlug = "como-implementar-ia-en-una-empresa";

  it("un artículo retirado publicado o reanudado en la BD no llega a ninguna lista pública", async () => {
    db.rows = [row(retiredSlug), row("articulo-normal")];
    for (const list of [await getAllArticles("ia"), await getAllArticlesStrict("ia")]) {
      expect(list.map((article) => article.slug)).toContain("articulo-normal");
      expect(list.map((article) => article.slug)).not.toContain(retiredSlug);
    }
    expect(await getArticle("ia", retiredSlug)).toBeNull();
  });

  it("el panel (includeUnpublished) sí lo ve, para poder pausarlo o borrarlo", async () => {
    db.rows = [row(retiredSlug, { status: "PAUSED" })];
    expect((await getAllArticles("ia", true)).map((article) => article.slug)).toContain(retiredSlug);
  });
});

describe("wordCount y tiempo de lectura salen del texto real", () => {
  it("countArticleWords cuenta introducción, secciones, subsecciones, recuadros y conclusión", () => {
    const content = { introduction: "uno dos", sections: [{ title: "tres", content: "cuatro cinco", subsections: [{ title: "seis", content: "siete" }], callout: { title: "ocho", content: "nueve" } }], conclusion: "diez" };
    expect(countArticleWords(content)).toBe(10);
  });

  it("el JSON-LD declara las palabras reales, no readTime × 200", async () => {
    db.rows = [row("largo", { readTime: 19, content: { introduction: words(1791), sections: [] } })];
    const article = await getArticle("ia", "largo");
    if (!article) throw new Error("article missing");
    const schema = generateArticleSchema(article, "ia") as { wordCount: number };
    expect(schema.wordCount).toBe(1791);
  });

  it("el tiempo de lectura visible se deriva del contenido aunque el guardado esté inflado", async () => {
    db.rows = [row("inflado", { readTime: 19, content: { introduction: words(1791), sections: [] } })];
    const article = await getArticle("ia", "inflado");
    expect(article?.readTime).toBe(readTimeFromContent({ introduction: words(1791) }));
    expect(article?.readTime).toBe(9);
    const listed = (await getAllArticles("ia")).find((item) => item.slug === "inflado");
    expect(listed?.readTime).toBe(9);
  });
});

describe("categoría legible", () => {
  it("un slug de categoría SEO se muestra con su nombre en llms-full y en el .md", async () => {
    expect(categoryLabel("ia", "fundamentos-inteligencia-artificial")).not.toBe("fundamentos-inteligencia-artificial");
    expect(categoryLabel("ambiental", "nuevas-tecnologias-ambientales")).not.toMatch(/-/);
    db.rows = [row("con-slug", { category: "fundamentos-inteligencia-artificial" })];
    const article = await getArticle("ia", "con-slug");
    if (!article) throw new Error("article missing");
    const text = renderArticle(article, "ia", "https://example.org");
    expect(text).not.toContain("Categoría: fundamentos-inteligencia-artificial");
    expect(text).toContain(`Categoría: ${categoryLabel("ia", "fundamentos-inteligencia-artificial")}`);
  });

  it("un slug NO canónico («automatizacion») se resuelve a la categoría canónica donde ya cae en las listas", () => {
    expect(categoryLabel("ia", "automatizacion")).toBe(categoryLabel("ia", "productividad-automatizacion-ia"));
    expect(categoryLabel("ia", "automatizacion")).not.toMatch(/-|^automatizacion$/);
    expect(mapArticleCategoryToSeoCategory("ia", "automatizacion")?.slug).toBe("productividad-automatizacion-ia");
  });

  it("el JSON-LD usa la misma función: articleSection con el nombre y keywords con el nombre de la categoría solo si la etiqueta es su slug", async () => {
    db.rows = [row("guia", { category: "automatizacion", tags: ["automatizacion", "fundamentos-inteligencia-artificial", "Agentes"] })];
    const article = await getArticle("ia", "guia");
    if (!article) throw new Error("article missing");
    const schema = generateArticleSchema(article, "ia") as { articleSection: string; keywords: string };
    expect(schema.articleSection).toBe(categoryLabel("ia", "productividad-automatizacion-ia"));
    expect(schema.keywords).toBe(`automatizacion, ${categoryLabel("ia", "fundamentos-inteligencia-artificial")}, Agentes`);
  });

  it("una categoría que no es slug conocido se deja tal cual", () => {
    expect(categoryLabel("ia", "Agentes y automatización")).toBe("Agentes y automatización");
  });
});
