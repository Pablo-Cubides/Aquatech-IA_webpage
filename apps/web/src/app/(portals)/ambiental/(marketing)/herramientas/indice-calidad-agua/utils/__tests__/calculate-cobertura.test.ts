/* eslint-disable @typescript-eslint/no-non-null-assertion */
/**
 * WQI y DWQI: «calculado sobre N de M parámetros» y sin categoría tranquilizadora por debajo del mínimo (RIG-013, R7). Datos ficticios.
 */
import { describe, it, expect } from "vitest";
import { calculateWQI } from "../calculate-wqi";
import { calculateDWQI } from "../calculate-dwqi";
import { DWQI_CATEGORIES } from "../../data/dwqi-parameters";
import { WQI_CATEGORIES } from "../../data/wqi-parameters";
import { coverageLine, resultColor } from "../index-presentation";
import type { WaterSample } from "../../types";

const muestra = (parameters: WaterSample["parameters"]): WaterSample => ({
  id: "c", sampleDate: "2026-12-01", location: "Río ficticio", country: "Internacional", dataSource: "manual", parameters,
});

describe("DWQI: cobertura", () => {
  it("con un solo parámetro no emite valor ni categoría: «cobertura insuficiente»", () => {
    const r = calculateDWQI(muestra([{ name: "pH", value: 7, unit: "u" }]))!;
    expect(r.value).toBeNull();
    expect(r.category).toBe("Cobertura insuficiente");
    expect(r.coverage).toMatchObject({ used: 1, minimum: 4 });
    expect(coverageLine(r)).toMatch(/Cobertura insuficiente: solo 1 de los \d+ parámetros del método/);
  });

  it("con suficientes parámetros declara «calculado sobre N de M» y no usa el color de categoría si es parcial", () => {
    const r = calculateDWQI(
      muestra([
        { name: "pH", value: 7, unit: "u" },
        { name: "Turbiedad", value: 0.5, unit: "UNT" },
        { name: "TDS", value: 100, unit: "mg/L" },
        { name: "Cloruros", value: 50, unit: "mg/L" },
      ]),
    )!;
    expect(r.value).not.toBeNull();
    expect(r.coverage!.used).toBe(4);
    expect(coverageLine(r)).toMatch(/^Índice calculado sobre 4 de \d+ parámetros del método; sin los parámetros críticos no se puede decir que el agua sea apta, ni segura, ni de buena calidad\./);
    expect(resultColor("DWQI", r, "#22c55e")).toBe("#6b7280");
  });

  it("ninguna categoría dice «apta», «sin restricciones» ni «excelente… para consumo»", () => {
    for (const c of DWQI_CATEGORIES.filter((x) => x.category !== "No apta")) {
      expect(c.description, c.category).not.toMatch(/apta|sin restricciones|potable|segura/i);
    }
    expect(DWQI_CATEGORIES.map((c) => c.description).join(" ")).not.toContain("Agua excelente, apta para consumo sin restricciones");
  });
});

describe("WQI: cobertura", () => {
  it("por debajo del mínimo no emite valor ni categoría", () => {
    const r = calculateWQI(muestra([{ name: "pH", value: 7, unit: "u" }]))!;
    expect(r.value).toBeNull();
    expect(r.category).toBe("Cobertura insuficiente");
    expect(r.coverage!.used).toBeLessThan(r.coverage!.minimum);
  });

  it("las categorías son una convención del método, no una conclusión sobre la salud", () => {
    for (const c of WQI_CATEGORIES) expect(c.description).toMatch(/convención del índice/);
  });
});
