/** ING-H1: cada página de matriz muestra su ejemplo resuelto, con el enlace a la comparación. */
import React from "react";
import { renderToStaticMarkup } from "react-dom/server";
import { describe, expect, it } from "vitest";
import EjemploResuelto from "./EjemploResuelto";

describe("EjemploResuelto", () => {
  it.each([
    ["leopold", ["Un ejemplo resuelto", "Desmonte y limpieza", ">72<", "S = 72"]],
    ["conesa", ["Un ejemplo resuelto", ">57<", ">Severo<", "= 57"]],
    ["battelle", ["Un ejemplo resuelto", "Total UIA", "−260", "350 UIP"]],
  ] as const)("%s muestra su caso resuelto y enlaza la comparación", (type, textos) => {
    const html = renderToStaticMarkup(<EjemploResuelto type={type} />).replace("-260", "−260");
    for (const texto of textos) expect(html).toContain(texto);
    expect(html).toContain('href="/ambiental/blog/matrices-eia-leopold-conesa"');
    expect(html).toContain("valores son ilustrativos");
    if (type === "battelle") expect(html).toContain("escala simplificada de esta herramienta; el método original usa funciones de transformación a una escala de 0 a 1");
  });

  it("un tipo desconocido no pinta nada", () => {
    expect(renderToStaticMarkup(<EjemploResuelto type="otra" />)).toBe("");
  });
});
