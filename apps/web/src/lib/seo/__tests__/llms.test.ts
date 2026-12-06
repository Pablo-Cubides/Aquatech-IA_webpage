import { beforeAll, describe, expect, it, vi } from "vitest";

// Sin base de datos en pruebas: solo los articulos publicados en codigo.
vi.mock("@/lib/services/blog-store", () => ({
  getStoredArticles: async () => [],
  getStoredArticlesStrict: async () => [],
  getStoredArticlesSync: () => [],
}));

import { getAllArticles, getStaticArticles } from "@/lib/blog-articles";
import { getToolsByPortal } from "@/lib/services/tools-registry";
import { toPlainText } from "@/lib/text/plain-text";
import { TOOL_SPECS } from "../tool-specs";
import { buildLlmsFullTxt, buildLlmsTxt, renderArticle } from "../llms";
import { GET as getLlms } from "@/app/llms.txt/route";

const BASE = "https://aquatechia.com";

describe("llms.txt y llms-full.txt", () => {
  let full = "";
  let index = "";
  let started = 0;
  let elapsedMs = 0;

  beforeAll(async () => {
    started = performance.now();
    full = await buildLlmsFullTxt(BASE);
    elapsedMs = performance.now() - started;
    index = await buildLlmsTxt(BASE);
  });

  it("genera llms-full.txt en menos de 2 s y de un tamaño de decenas a cientos de KB", () => {
    expect(elapsedMs).toBeLessThan(2000);
    expect(Buffer.byteLength(full)).toBeGreaterThan(80_000);
  });

  it("incluye cada articulo con titulo, URL canonica, fechas, autor y portal", async () => {
    for (const portal of ["ia", "ambiental"] as const) {
      for (const article of await getAllArticles(portal)) {
        expect(full, article.slug).toContain(`- URL canónica: ${BASE}/${portal}/blog/${article.slug}`);
        expect(full, article.slug).toContain(`### ${toPlainText(article.title)}`);
        expect(full, article.slug).toContain(`- Publicado: ${article.date}`);
        expect(full, article.slug).toContain(`- Autor: ${article.author.name}`);
      }
    }
  });

  it("lleva el cuerpo completo: cada seccion y subseccion de cada articulo aparece con su texto", async () => {
    const flat = full.replace(/\s+/g, " ");
    for (const portal of ["ia", "ambiental"] as const) {
      for (const article of await getAllArticles(portal)) {
        for (const section of article.content.sections) {
          expect(full, `${article.slug}: ${section.title}`).toContain(toPlainText(section.title));
          // llms-full escribe cada enlace con su URL (VIS-007): una línea con enlaces no se compara palabra a palabra con el texto plano
          // (p. ej. la sección «Lee también» de los artículos migrados, SPEC-214); se sondea la primera línea de texto sin enlaces.
          const rawLines = section.content.split("\n");
          const firstLine =
            toPlainText(section.content, { multiline: true })
              .split("\n")
              .find((line, i) => line.trim().length > 20 && !(rawLines[i] ?? "").includes("](")) ?? "";
          const probe = firstLine.replace(/\s+/g, " ").slice(0, 60);
          if (probe) expect(flat, `${article.slug}: ${section.title}`).toContain(probe);
        }
      }
    }
  });

  it("no contiene HTML, negritas ni enlaces Markdown sueltos", () => {
    expect(full).not.toMatch(/\*\*/);
    expect(full).not.toMatch(/<\/?(p|div|ul|li|strong|em|a|span|br|h\d)[ >/]/i);
    expect(full).not.toMatch(/\]\(https?:/);
    expect(full).not.toMatch(/&(nbsp|amp|lt|gt|quot);/);
  });

  it("describe las herramientas del registro con URL canonica, qué calcula, metodologia y datos", () => {
    const tools = [...getToolsByPortal("ia"), ...getToolsByPortal("ambiental")];
    expect(tools.length).toBeGreaterThanOrEqual(12);
    for (const tool of tools) {
      expect(TOOL_SPECS[tool.slug], `ficha de ${tool.slug}`).toBeDefined();
      expect(full).toContain(`- URL canónica: ${BASE}${tool.url}`);
    }
    expect(full).toContain("Resolución 2115 de 2007");
    expect(full).toContain("- Norma o metodología que implementa:");
    expect(full).toContain("- Datos que necesita:");
  });

  it("descubrimiento: llms.txt enlaza al .md de cada articulo y llms-full lo declara en cada ficha", async () => {
    for (const portal of ["ia", "ambiental"] as const) {
      for (const article of await getAllArticles(portal)) {
        expect(index, article.slug).toContain(`(${BASE}/${portal}/blog/${article.slug}.md)`);
        expect(full, article.slug).toContain(`- Versión Markdown: ${BASE}/${portal}/blog/${article.slug}.md`);
      }
    }
    expect(index).toContain("Para citar, usa la URL canónica sin `.md`");
  });

  it("el endpoint conserva completas las descripciones de todas las herramientas", async () => {
    const response = await getLlms();
    expect(response.status).toBe(200);
    const text = await response.text();
    for (const portal of ["ia", "ambiental"] as const) {
      for (const tool of getToolsByPortal(portal)) {
        expect(text).toContain(`- [${toPlainText(tool.name)}](${BASE}${tool.url}): ${toPlainText(tool.description)}`);
      }
    }
  });

  it("conserva la fecha al final de una referencia larga en articulo y documento completo", () => {
    const article = getStaticArticles("ambiental").find((item) => item.slug === "superpoder-borra-cafe-limpiar-agua");
    const description = article?.references?.[0]?.description;
    if (!article || !description) throw new Error("Falta la referencia de la borra de café");
    expect(description.length).toBeGreaterThan(300);
    expect(description).toContain("Consultado el 2026-11-21.");
    expect(renderArticle(article, "ambiental", BASE)).toContain(description);
    expect(full).toContain(description);
  });

  it("trunca resúmenes largos por palabras e indica que están incompletos", () => {
    const article = getStaticArticles("ia")[0];
    const excerpt = `${"palabra ".repeat(75)}extraordinaria final`;
    const output = renderArticle({ ...article, excerpt }, "ia", BASE);
    const summary = output.split(String.fromCharCode(10)).find((line) => line.startsWith("Resumen: ")) ?? "";
    expect(summary).toMatch(/palabra…$/);
    expect(summary).not.toContain("extraord");
  });

  it("llms.txt es un indice breve que apunta a llms-full.txt", () => {
    expect(index).toContain(`${BASE}/llms-full.txt`);
    expect(Buffer.byteLength(index)).toBeLessThan(12_000);
    expect(index).toMatch(/^# AquatechIA/);
  });
});
