import { describe, expect, it } from "vitest";
import { blogArticleSchema } from "@ia-next/contracts";
import { NEW_IA_ARTICLES_V2, NEW_AMBIENTAL_ARTICLES_V2 } from "@/lib/articles";
import { MIGRATED_WITH_SHORT_TAGS, parseMigratedArticle } from "@/lib/articles/migrated-legacy";

// SPEC-214: los 12 artículos migrados con dos etiquetas son la ÚNICA excepción al contrato, y solo puede encoger.
const registry = [...NEW_IA_ARTICLES_V2, ...NEW_AMBIENTAL_ARTICLES_V2];

describe("excepción de etiquetas de los artículos migrados (SPEC-214)", () => {
  it("todo artículo del registro con menos de 3 etiquetas está en la lista, y nada más", () => {
    const short = registry.filter((article) => article.tags.length < 3).map((article) => article.slug).sort();
    expect(short).toEqual([...MIGRATED_WITH_SHORT_TAGS].sort());
  });

  it("cada slug de la lista sigue incumpliendo SOLO la regla de etiquetas (si ya cumple, quítalo de la lista)", () => {
    for (const slug of MIGRATED_WITH_SHORT_TAGS) {
      const article = registry.find((candidate) => candidate.slug === slug);
      expect(article, `${slug} ya no está en el registro: quítalo de MIGRATED_WITH_SHORT_TAGS`).toBeDefined();
      const result = blogArticleSchema.safeParse(article);
      expect(result.success, `${slug} ya cumple el contrato: quítalo de MIGRATED_WITH_SHORT_TAGS`).toBe(false);
      if (!result.success) expect(result.error.issues.map((issue) => issue.path.join("."))).toEqual(["tags"]);
    }
  });

  it("un artículo nuevo con dos etiquetas NO pasa por la excepción", () => {
    const base = structuredClone(registry.find((article) => article.tags.length >= 3) ?? registry[0]);
    expect(() => parseMigratedArticle({ ...base, slug: "articulo-nuevo-con-dos-etiquetas", tags: ["a", "b"] })).toThrow();
    expect(() => parseMigratedArticle({ ...base, tags: ["a", "b"] })).toThrow(); // ni siquiera con el slug de otro artículo estricto
  });

  it("la excepción sigue exigiendo el resto del contrato (límite de 7 etiquetas, título, etc.)", () => {
    const slug = MIGRATED_WITH_SHORT_TAGS[0];
    const base = structuredClone(registry.find((article) => article.slug === slug) ?? registry[0]);
    expect(() => parseMigratedArticle({ ...base, tags: Array.from({ length: 8 }, (_, i) => `t${i}`) })).toThrow();
    expect(() => parseMigratedArticle({ ...base, title: "x" })).toThrow();
    expect(() => parseMigratedArticle({ ...base, tags: [] })).toThrow();
    expect(() => parseMigratedArticle(base)).not.toThrow();
  });
});
