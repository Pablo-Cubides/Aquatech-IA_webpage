/**
 * ING-H1 / PR 3: <lastmod> real solo en el sitemap, para las URL con un cambio de fondo.
 * Garantiza que (1) el sitemap lleva esas fechas y solo esas, (2) el JSON-LD y la página NO cambian, y (3) nada más
 * importa la fuente del sitemap.
 */
import fs from "node:fs";
import path from "node:path";
import { describe, expect, it, vi } from "vitest";
import { SITEMAP_LASTMOD } from "@/lib/seo/sitemap-lastmod";
import { generateArticleSchema } from "@/lib/blog-seo";
import { getStaticArticles } from "@/lib/blog-articles";
import { buildSitemapEntries } from "@/lib/seo/sitemap-entries";

const SRC = path.resolve(__dirname, "../../..");
const LISTA = [
  "/ambiental/blog/matrices-eia-leopold-conesa",
  "/ia/blog/que-es-un-modelo-de-lenguaje",
  "/ambiental/blog/gestion-ambiental-empresarial-colombia",
  "/ambiental/blog/plan-de-contingencia-sequia-industria-colombia",
  "/ia/blog/chatgpt-gemini-claude-para-empresas",
  "/ia/blog/disfraz-halloween-inteligencia-artificial",
  "/ambiental/herramientas/generador-matrices/matrices/leopold",
  "/ambiental/herramientas/generador-matrices/matrices/conesa",
  "/ambiental/herramientas/generador-matrices/matrices/battelle",
];
// Medianoche de Colombia (-05:00) del 22-dic.
const LASTMOD_22 = "2026-12-22T05:00:00.000Z";
// RIG-040 (23-dic): el artículo de gestión ambiental empresarial recibe su propia fecha.
const LASTMOD_23 = "2026-12-23T05:00:00.000Z";
const DEL_23 = "/ambiental/blog/gestion-ambiental-empresarial-colombia";

describe("fuente del sitemap", () => {
  it("tiene exactamente la lista aprobada, con fecha AAAA-MM-DD real del 22-dic-2026", () => {
    expect(Object.keys(SITEMAP_LASTMOD).sort()).toEqual([...LISTA].sort());
    for (const [ruta, fecha] of Object.entries(SITEMAP_LASTMOD)) expect(fecha, ruta).toBe(ruta === DEL_23 ? "2026-12-23" : "2026-12-22");
  });

  it("cada artículo de la lista existe en el registro y no está retirado", () => {
    for (const ruta of LISTA.filter((r) => r.includes("/blog/"))) {
      const [, portal, , slug] = ruta.split("/");
      expect(getStaticArticles(portal as "ia" | "ambiental").some((a) => a.slug === slug), ruta).toBe(true);
    }
  });
});

describe("sitemap", () => {
  it("las URL de la lista llevan <lastmod> del 22-dic y las demás conservan su fecha de antes", async () => {
    const entries = await buildSitemapEntries();
    const porUrl = new Map(entries.map((e) => [new URL(e.url).pathname, e]));
    for (const ruta of LISTA) {
      const entrada = porUrl.get(ruta);
      expect(entrada, `${ruta} está en el sitemap`).toBeDefined();
      expect(new Date((entrada?.lastModified ?? "") as Date).toISOString(), ruta).toBe(ruta === DEL_23 ? LASTMOD_23 : LASTMOD_22);
    }
    // Un artículo fuera de la lista (solo se le cambió un enlace) NO recibe la fecha de hoy.
    for (const ruta of ["/ambiental/blog/como-leer-informe-laboratorio-agua-parametros", "/ambiental/blog/residuos-fiestas-fin-de-ano-agua"]) {
      const entrada = porUrl.get(ruta);
      if (entrada?.lastModified) expect(new Date(entrada.lastModified as Date).toISOString(), ruta).not.toBe(LASTMOD_22);
    }
    // Las herramientas que solo ganaron relatedArticles tampoco.
    expect(porUrl.get("/ia/herramientas/visor-difusion")?.lastModified).toBeUndefined();
  });

  it("software-gestion-ambiental-agua ya no está en el sitemap", async () => {
    const urls = (await buildSitemapEntries()).map((e) => e.url);
    expect(urls.some((u) => u.includes("software-gestion-ambiental-agua"))).toBe(false);
  });
});

describe("el JSON-LD y la página no cambian por la fecha del sitemap", () => {
  const articulos = LISTA.filter((r) => r.includes("/blog/")).map((ruta) => {
    const [, portal, , slug] = ruta.split("/");
    const article = getStaticArticles(portal as "ia" | "ambiental").find((a) => a.slug === slug);
    if (!article) throw new Error(`${ruta} no existe en el registro`);
    return { portal: portal as "ia" | "ambiental", article };
  });

  it("dateModified del JSON-LD sale solo del campo del artículo, nunca de la fuente del sitemap", () => {
    for (const { portal, article } of articulos) {
      const schema = generateArticleSchema(article, portal) as { dateModified?: string };
      // Si el artículo ya declaraba dateModified, el JSON-LD sigue con ESE valor (no con el del sitemap); si no, no sale ninguno.
      expect(schema.dateModified ?? "", article.slug).not.toContain("2026-12-22");
      if (!article.dateModified) expect(schema.dateModified, article.slug).toBeUndefined();
    }
  });

  it("el JSON-LD es idéntico con la fuente del sitemap vacía", async () => {
    const real = articulos.map(({ portal, article }) => JSON.stringify(generateArticleSchema(article, portal)));
    vi.resetModules();
    vi.doMock("@/lib/seo/sitemap-lastmod", () => ({ SITEMAP_LASTMOD: {}, sitemapLastmodFor: () => undefined }));
    const { generateArticleSchema: sinFuente } = await import("@/lib/blog-seo");
    const vacio = articulos.map(({ portal, article }) => JSON.stringify(sinFuente(article, portal)));
    vi.doUnmock("@/lib/seo/sitemap-lastmod");
    expect(vacio).toEqual(real);
    for (const json of real) expect(json).not.toContain("2026-12-22");
  });

  it("solo sitemap-entries.ts importa la fuente (ni el JSON-LD, ni las páginas, ni llms.txt)", () => {
    const importadores: string[] = [];
    const recorrer = (dir: string) => {
      for (const nombre of fs.readdirSync(dir, { withFileTypes: true })) {
        const completa = path.join(dir, nombre.name);
        if (nombre.isDirectory()) {
          if (nombre.name !== "node_modules" && nombre.name !== ".next") recorrer(completa);
        } else if (/\.(ts|tsx|mjs)$/.test(nombre.name) && !/\.test\./.test(nombre.name)) {
          if (fs.readFileSync(completa, "utf8").includes("sitemap-lastmod")) importadores.push(path.relative(SRC, completa).replace(/\\/g, "/"));
        }
      }
    };
    recorrer(SRC);
    expect(importadores.sort()).toEqual(["lib/seo/sitemap-entries.ts", "lib/seo/sitemap-lastmod.ts"]);
  });
});
