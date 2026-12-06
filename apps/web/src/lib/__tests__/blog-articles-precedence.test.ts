/**
 * SPEC-214: el repositorio manda. Un slug del registro de código se sirve siempre desde el código, aunque la base de datos
 * tenga (o llegue a tener) una fila con ese slug; la base sigue sirviendo los artículos que NO están en el registro.
 */
import { describe, expect, it, vi } from "vitest";

const row = (slug: string, title: string, portal = "ia") => ({
  id: slug, portal, slug, title, category: "Test", date: "2026-03-01", readTime: 3, excerpt: "Resumen de la fila de la base de datos",
  heroImage: "/x.jpg", author: { name: "Autor", avatar: "/a.png" }, content: { introduction: "Intro de la base", sections: [] },
  tags: ["a", "b", "c"], status: "PUBLISHED", source: "ADMIN", publishedAt: "2026-03-01T13:00:00.000Z",
});
const rows = vi.hoisted(() => ({ list: [] as unknown[] }));

vi.mock("@/lib/services/blog-store", () => ({
  getStoredArticles: async () => rows.list,
  getStoredArticlesStrict: async () => rows.list,
  getStoredArticlesSync: () => rows.list,
}));
vi.mock("@/lib/observability/degradation", () => ({ reportDegradation: vi.fn() }));

import { getAllArticles, getArticle, getArticleSync, isManagedInRepository } from "@/lib/blog-articles";

const MIGRATED = "que-es-un-modelo-de-lenguaje";

describe("precedencia código > base de datos (SPEC-214)", () => {
  it("isManagedInRepository distingue el registro por portal y slug", () => {
    expect(isManagedInRepository("ia", MIGRATED)).toBe(true);
    expect(isManagedInRepository("ambiental", MIGRATED)).toBe(false);
    expect(isManagedInRepository("ia", "borrador-solo-en-la-base")).toBe(false);
    expect(isManagedInRepository("ia", "constructor")).toBe(false);
  });

  it("getArticle, getArticleSync y getAllArticles sirven la versión del código aunque la base tenga otra con el mismo slug", async () => {
    rows.list = [row(MIGRATED, "Título editado en la base de datos"), row("solo-en-la-base", "Solo en la base")];
    const fromCode = await getArticle("ia", MIGRATED);
    expect(fromCode?.title).not.toBe("Título editado en la base de datos");
    expect(getArticleSync("ia", MIGRATED)?.title).toBe(fromCode?.title);
    const list = await getAllArticles("ia");
    expect(list.filter((article) => article.slug === MIGRATED)).toHaveLength(1);
    expect(list.find((article) => article.slug === MIGRATED)?.source).toBe("CODE");
  });

  it("también en el panel (includeUnpublished) la fila tapada no sustituye al código", async () => {
    rows.list = [{ ...row(MIGRATED, "Título editado en la base de datos"), status: "PAUSED" }];
    expect((await getArticle("ia", MIGRATED, true))?.title).not.toBe("Título editado en la base de datos");
    expect((await getAllArticles("ia", true)).filter((article) => article.slug === MIGRATED)).toHaveLength(1);
  });

  it("un artículo que solo está en la base de datos se sigue sirviendo desde ella", async () => {
    rows.list = [row("solo-en-la-base", "Solo en la base")];
    expect((await getArticle("ia", "solo-en-la-base"))?.title).toBe("Solo en la base");
    expect((await getAllArticles("ia")).some((article) => article.slug === "solo-en-la-base")).toBe(true);
  });

  it("con la base caída el artículo migrado se sigue sirviendo (ya no depende de ella)", async () => {
    rows.list = [];
    expect((await getArticle("ia", MIGRATED))?.slug).toBe(MIGRATED);
  });
});
