/**
 * DIS-006: el bloque SEO de las herramientas se pinta con los colores del portal.
 * Antes era texto blanco/gris claro también en Ambiental (fondo blanco): 1:1 y 1,47:1.
 */
import React from "react";
import { renderToStaticMarkup } from "react-dom/server";
import { describe, expect, it } from "vitest";
import ToolSeoBlock from "../ToolSeoBlock";

const render = (slug: string, portal: "ia" | "ambiental") =>
  renderToStaticMarkup(<ToolSeoBlock slug={slug} portal={portal} related={[{ href: "/x", label: "Relacionado" }]} />);

describe("ToolSeoBlock: tono por portal", () => {
  it.each(["visor-mapas-ambientales", "generador-matrices", "normas-ambientales", "analisis-correlaciones", "indice-calidad-agua", "indice-calidad-aire"])(
    "Ambiental (%s) no usa texto blanco ni gris claro sobre fondo blanco",
    (slug) => {
      const html = render(slug, "ambiental");
      expect(html).toContain("Preguntas frecuentes");
      expect(html).not.toContain("text-white");
      expect(html).not.toContain("text-gray-300");
      expect(html).not.toContain("text-cyan-400");
      expect(html).toContain("text-slate-900");
      expect(html).toContain("text-gray-700");
    },
  );

  it.each(["como-funcionan-llm", "visor-difusion", "filtrado-ia", "parametros-decodificacion", "modelos-tendencia", "papers-ia"])(
    "IA (%s) conserva los colores sobre fondo oscuro",
    (slug) => {
      const html = render(slug, "ia");
      expect(html).toContain("text-white");
      expect(html).toContain("text-gray-300");
      expect(html).toContain("text-cyan-400");
      expect(html).not.toContain("text-slate-900");
    },
  );
});
