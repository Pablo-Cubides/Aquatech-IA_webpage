/**
 * Las fuentes regulatorias no llevan fechas de «Validado» que nadie comprobó (ING-003).
 * Rigor comprobó 3 de las 76 fechas de constants.ts contra la fuente y las tres tenían descripción o
 * numeración errónea: la fecha afirmaba una verificación que no se hizo. Y el pie «estos enlaces
 * apuntan a fuentes oficiales» era falso para las de tipo «secondary».
 */
import { readdirSync, readFileSync, statSync } from "node:fs";
import { join, resolve } from "node:path";
import { renderToStaticMarkup } from "react-dom/server";
import React from "react";
import { describe, expect, it } from "vitest";
import { RegulatorySourcesCard } from "./RegulatorySourcesCard";
import { REGULATORY_SOURCES } from "../lib/constants";
import type { RegulatorySource } from "../lib/constants";

const RAIZ_WEB = resolve(__dirname, "../../../../../../../../..");

describe("fuentes regulatorias sin fechas de validación", () => {
  const fuentes: RegulatorySource[] = [
    { name: "Ley X", url: "https://ejemplo.gov/x", description: "d", type: "official" },
    { name: "Nota de prensa", url: "https://prensa.example/n", description: "d", type: "secondary" },
  ];

  it("la tarjeta no pinta «Validado» ni afirma que todos los enlaces sean oficiales", () => {
    const html = renderToStaticMarkup(React.createElement(RegulatorySourcesCard, { sources: fuentes, country: "Colombia" }));
    expect(html).toContain("Ley X");
    expect(html).not.toMatch(/Validado/);
    expect(html).not.toMatch(/apuntan a fuentes oficiales/);
    expect(html).toMatch(/las secundarias no son documentos oficiales/);
  });

  it("ninguna entrada de REGULATORY_SOURCES lleva lastValidated", () => {
    const todas = Object.values(REGULATORY_SOURCES).flatMap((porDominio) => Object.values(porDominio).flat());
    expect(todas.length).toBeGreaterThan(50);
    for (const f of todas) expect(Object.keys(f), f.name).not.toContain("lastValidated");
  });

  it("ningún JSON de datos normativos (data/json ni public/data) lleva lastValidated", () => {
    const archivos = (dir: string): string[] =>
      readdirSync(dir).flatMap((n) => {
        const ruta = join(dir, n);
        return statSync(ruta).isDirectory() ? archivos(ruta) : ruta.endsWith(".json") ? [ruta] : [];
      });
    const conFecha = [join(RAIZ_WEB, "data/json"), join(RAIZ_WEB, "public/data")]
      .flatMap(archivos)
      .filter((f) => readFileSync(f, "utf8").includes("lastValidated"));
    expect(conFecha).toEqual([]);
  });
});
