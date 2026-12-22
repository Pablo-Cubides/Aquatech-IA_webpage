/**
 * ING-H1 / PR 2: software-gestion-ambiental-agua se une en gestion-ambiental-empresarial-colombia (RIG-035, PR 83).
 * Redirección permanente, fuera del registro, de los listados y del sitemap, y ningún enlace interno hacia él.
 */
import fs from "node:fs";
import path from "node:path";
import { describe, expect, it } from "vitest";
import { RETIRED_ARTICLES, isRetiredArticle, retiredArticleRedirects } from "@/lib/retired-articles.mjs";
import { getStaticArticles } from "@/lib/blog-articles";
import { buildSitemapEntries } from "@/lib/seo/sitemap-entries";

const SLUG = "software-gestion-ambiental-agua";
const DESTINO = "/ambiental/blog/gestion-ambiental-empresarial-colombia";

describe("retiro de software-gestion-ambiental-agua", () => {
  it("redirige de forma permanente (308) al artículo que lo absorbe", () => {
    const redireccion = retiredArticleRedirects().find((r) => r.source === `/ambiental/blog/${SLUG}`);
    expect(redireccion).toEqual({ source: `/ambiental/blog/${SLUG}`, destination: DESTINO, permanent: true });
    expect(isRetiredArticle("ambiental", SLUG)).toBe(true);
    expect(isRetiredArticle("ia", SLUG)).toBe(false);
  });

  it("el destino existe, está publicado y no es un artículo retirado", () => {
    const slug = DESTINO.replace("/ambiental/blog/", "");
    expect(getStaticArticles("ambiental").some((a) => a.slug === slug)).toBe(true);
    expect(isRetiredArticle("ambiental", slug)).toBe(false);
    for (const entry of RETIRED_ARTICLES) expect(entry.to.includes(SLUG), `${entry.slug} no redirige a un retirado`).toBe(false);
  });

  it("ya no está en el registro de artículos ni en el sitemap", async () => {
    expect(getStaticArticles("ambiental").some((a) => a.slug === SLUG)).toBe(false);
    expect((await buildSitemapEntries()).some((e) => e.url.includes(SLUG))).toBe(false);
  });

  it("ningún archivo del código fuente enlaza al slug retirado (salvo su redirección y esta prueba)", () => {
    const raiz = path.resolve(__dirname, "../..");
    const usos: string[] = [];
    const recorrer = (dir: string) => {
      for (const nombre of fs.readdirSync(dir, { withFileTypes: true })) {
        const completa = path.join(dir, nombre.name);
        if (nombre.isDirectory()) {
          if (nombre.name !== "node_modules" && nombre.name !== ".next") recorrer(completa);
        } else if (/\.(ts|tsx|mjs|json|md)$/.test(nombre.name) && fs.readFileSync(completa, "utf8").includes(SLUG)) {
          usos.push(path.relative(raiz, completa).replace(/\\/g, "/"));
        }
      }
    };
    recorrer(raiz);
    expect(usos.filter((u) => !/retired-software-gestion\.test|retired-articles\.mjs|tool-related-articles\.test|sitemap-lastmod\.test/.test(u))).toEqual([]);
  });
});
