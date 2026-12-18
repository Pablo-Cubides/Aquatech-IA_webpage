/* eslint-disable @typescript-eslint/no-non-null-assertion */

import { describe, it, expect } from "vitest";
import { calculateIRCA } from "../calculate-irca";
import { getIRCARiskCategory } from "../../data/irca-parameters";
import type { WaterSample } from "../../types";

/** Los seis análisis básicos del art. 1, todos dentro del límite. */
const BASICOS_OK = [
  { name: "Turbiedad", value: 1.0, unit: "UNT" },
  { name: "Color aparente", value: 5, unit: "UPC" },
  { name: "pH", value: 7.0, unit: "Unidades de pH" },
  { name: "Cloro residual libre", value: 0.5, unit: "mg/L" },
  { name: "Coliformes totales", value: 0, unit: "UFC/100mL" },
  { name: "Escherichia coli", value: 0, unit: "UFC/100mL" },
];
const con = (cambios: Record<string, number>, extra: WaterSample["parameters"] = []) => [
  ...BASICOS_OK.map((p) => (p.name in cambios ? { ...p, value: cambios[p.name] } : p)),
  ...extra,
];
const sampleOf = (parameters: WaterSample["parameters"], id = "t"): WaterSample => ({
  id,
  sampleDate: "2024-01-01",
  location: "Test Location",
  country: "Colombia",
  dataSource: "manual",
  parameters,
});

describe("calculateIRCA (con los seis básicos del art. 1; RIG-013)", () => {
  it("0 % y SIN RIESGO cuando los seis básicos cumplen, con la cobertura declarada", () => {
    const result = calculateIRCA(sampleOf(BASICOS_OK))!;
    expect(result.value).toBe(0);
    expect(result.category).toBe("Sin riesgo");
    expect(result.scope!.status).toBe("ordinario");
    expect(result.scope!.analyzedScore).toBe(77.5);
    expect(result.details.every((d) => d.value === "Cumple")).toBe(true);
  });

  it("suma los puntajes de lo que no cumple sobre los puntajes analizados", () => {
    // pH 5 (1,5) + turbiedad 10 (15) + E. coli 10 (25) = 41,5 sobre 77,5 = 53,55 %.
    const result = calculateIRCA(sampleOf(con({ pH: 5, Turbiedad: 10, "Escherichia coli": 10 })))!;
    expect(result.value).toBeCloseTo(53.55, 2);
    expect(result.category).toBe("Riesgo alto");
  });

  it("agrega puntajes adicionales (aluminio 3) al denominador y al numerador según cumplan", () => {
    const result = calculateIRCA(sampleOf(con({}, [{ name: "Aluminio", value: 0.1, unit: "mg/L" }])))!;
    expect(result.value).toBe(0);
    expect(result.scope!.analyzedScore).toBe(80.5);
  });

  it("pH fuera de rango solo pesa 1,5: queda en SIN RIESGO (1,5 / 77,5 = 1,94 %)", () => {
    const result = calculateIRCA(sampleOf(con({ pH: 5 })))!;
    expect(result.value).toBeCloseTo(1.94, 2);
    expect(result.category).toBe("Sin riesgo");
  });

  it("normaliza nombres de parámetros (mayúsculas, abreviados)", () => {
    const result = calculateIRCA(
      sampleOf([
        { name: "ph", value: 7.0, unit: "u" },
        { name: "TURBIEDAD", value: 1.0, unit: "UNT" },
        { name: "color", value: 5, unit: "UPC" },
        { name: "cloro libre", value: 0.5, unit: "mg/L" },
        { name: "coliformes", value: 0, unit: "UFC" },
        { name: "E. coli", value: 0, unit: "UFC/100mL" },
      ]),
    )!;
    expect(result.scope!.status).toBe("ordinario");
    expect(result.details).toHaveLength(6);
  });

  it("los detalles llevan parámetro, valor y descripción; lo que no cumple va primero", () => {
    const result = calculateIRCA(sampleOf(con({ pH: 5 })))!;
    expect(result.details[0]).toMatchObject({ parameter: "pH", value: "No cumple" });
    expect(result.details[0]).toHaveProperty("description");
    expect(result.details[1].value).toBe("Cumple");
  });

  it("valores extremos con los seis básicos: 100 % de lo analizado no cumple → INVIABLE", () => {
    const result = calculateIRCA(
      sampleOf([
        { name: "pH", value: 0, unit: "u" },
        { name: "Turbiedad", value: 1000, unit: "UNT" },
        { name: "Color aparente", value: 500, unit: "UPC" },
        { name: "Cloro residual libre", value: 0, unit: "mg/L" },
        { name: "Coliformes totales", value: 100, unit: "UFC" },
        { name: "Escherichia coli", value: 50, unit: "UFC" },
      ]),
    )!;
    expect(result.value).toBe(100);
    expect(result.details.every((d) => d.value === "No cumple")).toBe(true);
  });
});

describe("getIRCARiskCategory", () => {
  it("clasifica los bordes de la Resolución 2115 y los valores entre rangos", () => {
    const category = (value: number) => getIRCARiskCategory(value)?.category;
    expect(category(0)).toBe("Sin riesgo");
    expect(category(5)).toBe("Sin riesgo");
    expect(category(5.05)).toBe("Riesgo bajo"); // 5/99: antes caía en "Inviable sanitariamente"
    expect(category(5.1)).toBe("Riesgo bajo");
    expect(category(14)).toBe("Riesgo bajo");
    expect(category(14.05)).toBe("Riesgo medio");
    expect(category(35)).toBe("Riesgo medio");
    expect(category(35.05)).toBe("Riesgo alto");
    expect(category(80)).toBe("Riesgo alto");
    expect(category(80.05)).toBe("Inviable sanitariamente");
    expect(category(100)).toBe("Inviable sanitariamente");
  });
});
