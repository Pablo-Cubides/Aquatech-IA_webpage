/**
 * Lo que respalda cada valor de referencia del DWQI, y que la herramienta no se atribuya a la OMS
 * lo que la OMS no dice (ING-003, a partir de RIGOR-003).
 *
 * Origen: las 18 variables llevaban `referenceNorm: "WHO Guidelines"` y la interfaz hablaba de
 * «estándares de la OMS». Rigor leyó las Guidelines for drinking-water quality enteras: solo
 * nitratos, fluoruros y cloro residual son valores guía; ocho son umbrales de aceptabilidad que la
 * OMS lista como «sin valor guía» y siete no tienen respaldo.
 */
import { readFileSync, readdirSync, statSync } from "node:fs";
import { join, resolve } from "node:path";
import { describe, expect, it } from "vitest";
import {
  DWQI_PARAMETERS,
  REF_HERRAMIENTA,
  REF_OMS_ACEPTABILIDAD,
  REF_OMS_VALOR_GUIA,
} from "../../data/dwqi-parameters";

const nombresCon = (ref: string) => DWQI_PARAMETERS.filter((p) => p.referenceNorm === ref).map((p) => p.name).sort();

describe("referencias del DWQI", () => {
  it("conserva las 18 variables, cada una con uno de los tres rótulos", () => {
    expect(DWQI_PARAMETERS).toHaveLength(18);
    const permitidos = new Set([REF_OMS_VALOR_GUIA, REF_OMS_ACEPTABILIDAD, REF_HERRAMIENTA]);
    for (const p of DWQI_PARAMETERS) expect(permitidos.has(p.referenceNorm), p.name).toBe(true);
  });

  it("solo nitratos, fluoruros y cloro residual figuran como valor guía de la OMS", () => {
    expect(nombresCon(REF_OMS_VALOR_GUIA)).toEqual(["Cloro residual", "Fluoruros", "Nitratos"]);
  });

  it("ocho umbrales de aceptabilidad y siete valores de la herramienta sin norma", () => {
    expect(nombresCon(REF_OMS_ACEPTABILIDAD)).toEqual(
      ["Aluminio", "Cloruros", "Color", "Hierro", "Sodio", "Sulfatos", "TDS", "pH"].sort(),
    );
    expect(nombresCon(REF_HERRAMIENTA)).toEqual(
      ["Alcalinidad", "Calcio", "Conductividad", "Dureza total", "Fosfatos", "Magnesio", "Turbiedad"].sort(),
    );
  });

  it("los rótulos que no son valor guía no se llaman «estándar» ni «norma» de la OMS", () => {
    expect(REF_OMS_ACEPTABILIDAD).toMatch(/sin valor guía/);
    expect(REF_HERRAMIENTA).toMatch(/sin norma/);
    expect(REF_HERRAMIENTA).not.toMatch(/OMS|WHO/);
  });
});

describe("la herramienta del índice de calidad de agua no atribuye a la OMS lo que no es suyo", () => {
  const RAIZ = resolve(__dirname, "../..");
  const SRC = resolve(RAIZ, "../../../../../..");
  const PROHIBIDAS = [
    /WHO Guidelines/,
    /Internacional \(OMS\/WHO\)/,
    /DWQI \(OMS\)/,
    /ejemplo-DWQI-oms/,
    /norma de la OMS/,
    /est[aá]ndares (de la OMS|internacionales)/i,
  ];

  function archivos(dir: string, out: string[] = []): string[] {
    for (const nombre of readdirSync(dir)) {
      const ruta = join(dir, nombre);
      if (statSync(ruta).isDirectory()) {
        if (nombre !== "__tests__") archivos(ruta, out);
      } else if (/\.(ts|tsx)$/.test(nombre)) out.push(ruta);
    }
    return out;
  }

  it("ningún archivo de la herramienta ni sus textos compartidos usan las frases falsas", () => {
    const revisar = [
      ...archivos(RAIZ),
      join(SRC, "lib/seo/tool-specs.ts"),
      join(SRC, "lib/guides-data.ts"),
    ];
    expect(revisar.length).toBeGreaterThan(10);
    const hallazgos: string[] = [];
    for (const archivo of revisar) {
      const texto = readFileSync(archivo, "utf8");
      for (const patron of PROHIBIDAS) if (patron.test(texto)) hallazgos.push(`${archivo}: ${patron}`);
    }
    expect(hallazgos).toEqual([]);
  });
});
