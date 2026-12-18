/**
 * El WQI y el DWQI tienen sentidos opuestos (ING-003). Con la muestra de ejemplo del sitio salen WQI
 * 89.79 «Buena» y DWQI 89.77 «Muy pobre» uno junto al otro; sin una línea que diga cómo se lee cada
 * número, el visitante concluye que la herramienta está rota. El sentido se declara explícito junto a
 * las bandas de cada índice, no se deduce del orden (las tres tablas van de menor a mayor).
 */
import { renderToStaticMarkup } from "react-dom/server";
import React from "react";
import { describe, expect, it } from "vitest";
import { describeScale } from "@/lib/scales/scale-direction";
import { WQI_SCALE } from "../../data/wqi-parameters";
import { DWQI_SCALE } from "../../data/dwqi-parameters";
import { IRCA_SCALE } from "../../data/irca-parameters";
import IndexCard from "../../components/IndexCard";
import type { IndexResult } from "../../types";

const resultado = (value: number, category: string): IndexResult => ({
  value,
  category,
  riskLevel: "x",
  coverage: { used: 9, total: 9, minimum: 4 },
  details: [],
  calculationDate: new Date("2026-01-01T00:00:00Z"),
});

const escalaEn = (html: string) => /data-testid="escala-indice">([^<]*)</.exec(html)?.[1];

describe("sentido de lectura de cada índice", () => {
  it("WQI: más alto es mejor; DWQI e IRCA: más bajo es mejor (declarado, no deducido)", () => {
    expect(WQI_SCALE.direction).toBe("higher-is-better");
    expect(DWQI_SCALE.direction).toBe("lower-is-better");
    expect(IRCA_SCALE.direction).toBe("lower-is-better");
  });

  it("la frase sale de la tabla de cada índice", () => {
    expect(describeScale(WQI_SCALE)).toBe("Escala de 0 a 100 · más alto es mejor");
    expect(describeScale(DWQI_SCALE)).toBe("Escala de 0 a 100 o más · más bajo es mejor");
    expect(describeScale(IRCA_SCALE)).toBe("Escala de 0 a 100 · más bajo es mejor");
  });

  it("la tarjeta que ve el usuario muestra la frase junto al número, en los dos índices del ejemplo", () => {
    const wqi = renderToStaticMarkup(
      React.createElement(IndexCard, {
        type: "WQI", title: "WQI", subtitle: "NSF", result: resultado(89.79, "Buena"), color: "#84cc16",
        scale: WQI_SCALE, onExplain: () => {},
      }),
    );
    const dwqi = renderToStaticMarkup(
      React.createElement(IndexCard, {
        type: "DWQI", title: "DWQI", subtitle: "Agua potable", result: resultado(89.77, "Muy pobre"), color: "#f97316",
        scale: DWQI_SCALE, onExplain: () => {},
      }),
    );
    expect(escalaEn(wqi)).toBe("Escala de 0 a 100 · más alto es mejor");
    expect(escalaEn(dwqi)).toBe("Escala de 0 a 100 o más · más bajo es mejor");
    expect(wqi).toContain("89.79");
    expect(dwqi).toContain("89.77");
  });
});

describe("tarjeta: la cobertura va antes del nivel (RIG-013 §1.4)", () => {
  it("IRCA sin análisis básico: «Sin IRCA ordinario» donde iría el número, sin categoría ni escala, y la cobertura primero", () => {
    const sinIrca: IndexResult = {
      value: null,
      category: "Sin IRCA ordinario",
      details: [],
      calculationDate: new Date("2026-12-18T00:00:00Z"),
      scope: {
        status: "sin-irca", basicTotal: 6, basicPresent: 1, basicMissing: ["Turbiedad", "Color aparente"], observed: [], rejected: [],
        notices: [], calculatedOn: 1, totalCharacteristics: 22, analyzedScore: 1.5, notAnalyzed: [], unrecognized: [], indeterminate: [],
        overrides: [], formulaValue: 0, reminder: "recordatorio",
      },
    };
    const html = renderToStaticMarkup(
      React.createElement(IndexCard, { type: "IRCA", title: "IRCA", subtitle: "Colombia", result: sinIrca, color: "#22c55e", scale: IRCA_SCALE, onExplain: () => {} }),
    );
    expect(html).toContain("Sin IRCA ordinario");
    expect(html).not.toContain("escala-indice");
    expect(html).not.toMatch(/#22c55e/); // nada de verde en un resultado incompleto
    expect(html).not.toMatch(/apta|0\.00/i);
    expect(html.indexOf("cobertura-indice")).toBeLessThan(html.indexOf("Sin IRCA ordinario</div>"));
  });

  it("WQI completo: la línea «calculado sobre N de M parámetros» va antes del número", () => {
    const html = renderToStaticMarkup(
      React.createElement(IndexCard, { type: "WQI", title: "WQI", subtitle: "NSF", result: resultado(80, "Buena"), color: "#84cc16", scale: WQI_SCALE, onExplain: () => {} }),
    );
    expect(html).toContain("Índice calculado sobre 9 de 9 parámetros del método");
    expect(html.indexOf("cobertura-indice")).toBeLessThan(html.indexOf("80.00"));
  });
});
