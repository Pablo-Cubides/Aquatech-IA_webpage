/**
 * ING-H1 / RED-009 C5.3: enlaces de vuelta desde las herramientas a artículos YA publicados.
 * Cada slug de `relatedArticles` debe existir en el registro de artículos del mismo portal, no pasar de 3 ni repetirse.
 */
import React from "react";
import { renderToStaticMarkup } from "react-dom/server";
import { describe, expect, it } from "vitest";
import { getStaticArticles } from "@/lib/blog-articles";
import { getToolsByPortal } from "@/lib/services/tools-registry";
import { isRetiredArticle } from "@/lib/retired-articles.mjs";
import ToolSeoBlock, { MAX_RELATED_ARTICLES, resolveRelatedArticles } from "../ToolSeoBlock";

const portals = ["ia", "ambiental"] as const;

describe("relatedArticles de las herramientas", () => {
  for (const portal of portals) {
    const slugs = new Set(getStaticArticles(portal).map((a) => a.slug));
    for (const tool of getToolsByPortal(portal)) {
      const related = tool.relatedArticles ?? [];
      it(`${portal}/${tool.slug}: solo artículos publicados, sin repetir, máximo ${MAX_RELATED_ARTICLES}`, () => {
        expect(related.length).toBeLessThanOrEqual(MAX_RELATED_ARTICLES);
        expect(new Set(related).size).toBe(related.length);
        for (const slug of related) {
          expect(slugs.has(slug), `${slug} no existe en el registro de ${portal}`).toBe(true);
          expect(isRetiredArticle(portal, slug)).toBe(false);
        }
      });
    }
  }

  it("las 11 herramientas con artículo de relación real lo enlazan (hoy: todas menos el visor de mapas)", () => {
    const sin = portals.flatMap((p) => getToolsByPortal(p).filter((t) => !t.relatedArticles?.length).map((t) => t.slug));
    expect(sin).toEqual(["visor-mapas-ambientales"]);
  });

  it("software-gestion-ambiental-agua no se enlaza desde ninguna herramienta (se va a unir)", () => {
    const todos = portals.flatMap((p) => getToolsByPortal(p).flatMap((t) => t.relatedArticles ?? []));
    expect(todos).not.toContain("software-gestion-ambiental-agua");
  });

  it("resolveRelatedArticles ignora un slug inexistente y respeta el tope", () => {
    expect(resolveRelatedArticles(["no-existe"], "ia")).toEqual([]);
    expect(resolveRelatedArticles(undefined, "ia")).toEqual([]);
    const cuatro = ["que-es-un-modelo-de-lenguaje", "tokens-en-espanol-medicion-reproducible", "consumo-de-agua-de-la-inteligencia-artificial", "difusion-stable-diffusion"];
    expect(resolveRelatedArticles(cuatro, "ia")).toHaveLength(MAX_RELATED_ARTICLES);
  });

  it("el bloque pinta «Artículos relacionados» con enlaces a /<portal>/blog/<slug> y el título del artículo", () => {
    const html = renderToStaticMarkup(<ToolSeoBlock slug="visor-difusion" portal="ia" />);
    expect(html).toContain("Artículos relacionados");
    expect(html).toContain('href="/ia/blog/difusion-stable-diffusion"');
    expect(html).toContain('href="/ia/blog/disfraz-halloween-inteligencia-artificial"');
    expect(renderToStaticMarkup(<ToolSeoBlock slug="parametros-decodificacion" portal="ia" />)).toContain('href="/ia/blog/tokens-en-espanol-medicion-reproducible"');
    const agua = renderToStaticMarkup(<ToolSeoBlock slug="indice-calidad-agua" portal="ambiental" />);
    expect(agua).toContain('href="/ambiental/blog/calculadora-irca-calidad-agua"');
    expect(agua).toContain('href="/ambiental/blog/como-leer-informe-laboratorio-agua-parametros"');
  });

  it("sin artículos relacionados no pinta el apartado", () => {
    const html = renderToStaticMarkup(<ToolSeoBlock slug="visor-mapas-ambientales" portal="ambiental" />);
    expect(html).not.toContain("Artículos relacionados");
  });
});
