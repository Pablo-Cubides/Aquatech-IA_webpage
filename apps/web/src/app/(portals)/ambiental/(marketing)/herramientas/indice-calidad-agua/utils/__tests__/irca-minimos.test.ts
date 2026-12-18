/* eslint-disable @typescript-eslint/no-non-null-assertion */
/**
 * Casos firmados de RIG-013 (A3, plan de cierre 2026): el IRCA ordinario exige los seis análisis básicos del art. 1.
 * Cada fila sale de coordinacion/RIG-013-irca-minimos-y-conesa.md §1.3 (T1–T17) y está calculada a mano con los Cuadros 6 y 7.
 * Datos ficticios.
 */
import { describe, it, expect } from "vitest";
import { calculateIRCA, calculateMonthlyIRCA, describeIRCAScope, getIRCASummary } from "../calculate-irca";
import { IRCA_FRASE_BASE, IRCA_NOTA_VIGENCIA } from "../../data/irca-scope";
import { coverageHeadline, headlineValue, resultColor } from "../index-presentation";
import { generateReportHTML } from "../pdf-export";
import type { WaterSample, WaterParameter } from "../../types";

type P = WaterParameter;
const turb = (v = 1, censored?: "<" | ">"): P => ({ name: "Turbiedad", value: v, unit: "UNT", ...(censored ? { censored } : {}) });
const color = (v = 5): P => ({ name: "Color aparente", value: v, unit: "UPC" });
const ph = (v = 7): P => ({ name: "pH", value: v, unit: "u" });
const cloro = (v = 0.5, censored?: "<" | ">"): P => ({ name: "Cloro residual libre", value: v, unit: "mg/L", ...(censored ? { censored } : {}) });
const coli = (v = 0): P => ({ name: "Coliformes totales", value: v, unit: "UFC/100mL" });
const ecoli = (v = 0): P => ({ name: "Escherichia coli", value: v, unit: "UFC/100mL" });
const seis = (c: Partial<Record<string, number>> = {}): P[] => [
  turb(c.turb), color(c.color), ph(c.ph), cloro(c.cloro), coli(c.coli), ecoli(c.ecoli),
];

function muestra(parameters: P[], extra: Partial<WaterSample> = {}): WaterSample {
  return { id: "m", sampleDate: "2026-12-01", location: "Acueducto ficticio", country: "Colombia", dataSource: "manual", parameters, ...extra };
}

describe("RIG-013 §1.3: casos firmados", () => {
  it("T1: seis básicos cumplen → 0,00 % SIN RIESGO sobre 6 de 22 (77,5 puntos)", () => {
    const r = calculateIRCA(muestra(seis()))!;
    expect(r.value).toBe(0);
    expect(r.category).toBe("Sin riesgo");
    expect(r.scope).toMatchObject({ status: "ordinario", calculatedOn: 6, analyzedScore: 77.5, basicPresent: 6, basicMissing: [] });
  });

  it("T2: solo turbiedad fuera → 15 / 77,5 = 19,35 % MEDIO", () => {
    const r = calculateIRCA(muestra(seis({ turb: 8 })))!;
    expect(r.value).toBe(19.35);
    expect(r.category).toBe("Riesgo medio");
    expect(r.scope!.observed[0]).toMatchObject({ parameter: "Turbiedad", measured: "8" });
  });

  it("T3: ejemplo de 8 del artículo (6 + aluminio 3 + hierro 1,5; fallan turbiedad, coliformes totales y hierro) → 31,5 / 82 = 38,41 % ALTO", () => {
    const r = calculateIRCA(
      muestra([
        ...seis({ turb: 5, coli: 10 }),
        { name: "Aluminio", value: 0.1, unit: "mg/L" },
        { name: "Hierro total", value: 0.5, unit: "mg/L" },
      ]),
    )!;
    expect(r.scope!.analyzedScore).toBe(82);
    expect(r.value).toBe(38.41);
    expect(r.category).toBe("Riesgo alto");
  });

  it("T4: solo pH 7 → SIN IRCA ordinario, con lo que falta; no 0 % «apta»", () => {
    const r = calculateIRCA(muestra([ph(7)]))!;
    expect(r.value).toBeNull();
    expect(r.category).toBe("Sin IRCA ordinario");
    expect(r.riskLevel).toBeUndefined();
    expect(r.scope!.status).toBe("sin-irca");
    expect(r.scope!.basicMissing).toEqual(["Turbiedad", "Color aparente", "Cloro residual libre", "Coliformes totales", "Escherichia coli"]);
    expect(headlineValue(r)).toBe("Sin IRCA ordinario");
    expect(describeIRCAScope(r.scope!)).toMatch(/^Sin IRCA ordinario\. Faltan: Turbiedad, Color aparente, Cloro residual libre, Coliformes totales, Escherichia coli\./);
    expect(getIRCASummary(r)).not.toMatch(/cumplen|apta|sin riesgo/i);
  });

  it("T5: cinco básicos, sin E. coli → sin IRCA; falta E. coli", () => {
    const r = calculateIRCA(muestra(seis().filter((p) => p.name !== "Escherichia coli")))!;
    expect(r.value).toBeNull();
    expect(r.scope!.basicMissing).toEqual(["Escherichia coli"]);
  });

  it("T6: solo turbiedad 8 UNT → sin IRCA, pero se muestra lo observado fuera del límite", () => {
    const r = calculateIRCA(muestra([turb(8)]))!;
    expect(r.value).toBeNull();
    expect(r.scope!.observed).toEqual([
      expect.objectContaining({ parameter: "Turbiedad", measured: "8", unit: "UNT", limit: "máx. 2 UNT" }),
    ]);
    expect(getIRCASummary(r)).toMatch(/Valor\(es\) observado\(s\) fuera del límite: Turbiedad 8 UNT/);
    expect(getIRCASummary(r)).toMatch(/no indica que el resto del agua cumpla/);
  });

  it("T7: cloro «total» no es cloro residual libre → fila rechazada, sin IRCA", () => {
    const r = calculateIRCA(muestra([turb(), color(), ph(), { name: "Cloro total", value: 0.8, unit: "mg/L" }, coli(), ecoli()]))!;
    expect(r.value).toBeNull();
    expect(r.scope!.rejected[0].motivo).toMatch(/cloro total no es cloro residual libre/i);
    expect(r.scope!.basicMissing).toContain("Cloro residual libre");
    // También si se declara como desinfectante y el valor viene bajo el nombre de cloro libre:
    const declarado = calculateIRCA(muestra(seis(), { disinfectant: "cloro-total" }))!;
    expect(declarado.value).toBeNull();
    expect(declarado.scope!.rejected[0].motivo).toMatch(/cloro total/i);
  });

  it("T8: cloraminas (1,5 mg/L) → «caso no cubierto», sin IRCA ordinario", () => {
    const r = calculateIRCA(
      muestra([turb(), color(), ph(), { name: "Cloraminas", value: 1.5, unit: "mg/L" }, coli(), ecoli()]),
    )!;
    expect(r.value).toBeNull();
    expect(r.category).toBe("Caso no cubierto");
    expect(r.scope!.status).toBe("caso-no-cubierto");
    expect(r.scope!.uncovered).toMatch(/Caso no cubierto/);
    expect(r.scope!.uncovered).toMatch(/Cuadro 6 solo asigna puntaje al cloro residual libre/);
    const declarada = calculateIRCA(muestra(seis().filter((p) => p.name !== "Cloro residual libre"), { disinfectant: "ozono" }))!;
    expect(declarada.scope!.status).toBe("caso-no-cubierto");
  });

  it("T9: solo E. coli presente, los otros cinco cumplen → 25 / 77,5 = 32,26 % MEDIO, con el aviso del art. 11 par. 2", () => {
    const r = calculateIRCA(muestra(seis({ ecoli: 5 })))!;
    expect(r.value).toBe(32.26);
    expect(r.category).toBe("Riesgo medio");
    expect(r.scope!.notices.join(" ")).toMatch(/art\. 11, parágrafo 2/);
    expect(r.scope!.notices.join(" ")).toMatch(/ninguna muestra debe contener E\. coli/);
  });

  it("T12: solo pH 7 + una sustancia del art. 5 sobre su máximo → IRCA = 100 (parágrafo del art. 13) con advertencia de cobertura", () => {
    const r = calculateIRCA(muestra([ph(7), { name: "Plomo", value: 0.05, unit: "mg/L" }]))!;
    expect(r.value).toBe(100);
    expect(r.scope!.status).toBe("paragrafo-art13");
    expect(r.scope!.notices.join(" ")).toMatch(/análisis básico está incompleto/);
    expect(r.scope!.notices.join(" ")).toMatch(/Turbiedad/);
  });

  it("T13: mes con T2, T1 y una muestra incompleta → «parcial 9,68 % sobre 2 de 3», sin clasificación", () => {
    const m = calculateMonthlyIRCA([
      muestra(seis({ turb: 8 }), { id: "a", sampleDate: "2026-12-02" }),
      muestra(seis(), { id: "b", sampleDate: "2026-12-09" }),
      muestra([ph(7)], { id: "c", sampleDate: "2026-12-16" }),
    ]);
    expect(m).toHaveLength(1);
    expect(m[0]).toMatchObject({ value: 9.68, sampleCount: 2, totalSamples: 3, partial: true, category: null });
    expect(m[0].excluded).toEqual([expect.objectContaining({ id: "c" })]);
    expect(m[0].excluded[0].motivo).toMatch(/sin IRCA ordinario \(faltan: Turbiedad/);
  });

  it("T13b: un mes completo (M = N) sí se llama IRCA mensual y se clasifica", () => {
    const m = calculateMonthlyIRCA([muestra(seis({ turb: 8 }), { id: "a" }), muestra(seis(), { id: "b", sampleDate: "2026-12-09" })]);
    expect(m[0]).toMatchObject({ value: 9.68, partial: false, category: "Riesgo bajo" });
  });

  it("T14: turbiedad «< 0,1 UNT» cumple (censurado determinado)", () => {
    const r = calculateIRCA(muestra([turb(0.1, "<"), color(), ph(), cloro(), coli(), ecoli()]))!;
    expect(r.scope!.status).toBe("ordinario");
    expect(r.details.find((d) => d.parameter === "Turbiedad")?.complies).toBe(true);
  });

  it("T15: cloro libre «< 0,5 mg/L» es indeterminado → sin IRCA ordinario", () => {
    const r = calculateIRCA(muestra([turb(), color(), ph(), cloro(0.5, "<"), coli(), ecoli()]))!;
    expect(r.value).toBeNull();
    expect(r.scope!.basicMissing).toEqual(["Cloro residual libre"]);
    expect(r.scope!.indeterminate[0]).toMatch(/Cloro residual libre/);
  });

  it("T16: cloro libre 0,0 mg/L es un valor (incumple), no un dato faltante", () => {
    const r = calculateIRCA(muestra(seis({ cloro: 0 })))!;
    expect(r.scope!.status).toBe("ordinario");
    expect(r.scope!.basicMissing).toEqual([]);
    expect(r.value).toBe(19.35); // 15 / 77,5
    expect(r.details.find((d) => d.parameter === "Cloro residual libre")?.complies).toBe(false);
  });
});

describe("RIG-013 §1.4: lo que se muestra y lo que no", () => {
  it("la cobertura se lee antes del nivel y un resultado incompleto no usa color de categoría", () => {
    const sin = calculateIRCA(muestra([ph(7)]))!;
    expect(coverageHeadline("IRCA", sin)).toMatch(/^Sin IRCA ordinario/);
    expect(resultColor("IRCA", sin, "#22c55e")).toBe("#6b7280");
    const ok = calculateIRCA(muestra(seis()))!;
    expect(resultColor("IRCA", ok, "#22c55e")).toBe("#22c55e");
  });

  it("SIN RIESGO nunca es titular «apta»: cita el Cuadro 7, atribuida, y solo con los seis", () => {
    const ok = calculateIRCA(muestra(seis()))!;
    expect(ok.riskLevel).toMatch(/Nivel SIN RIESGO según el Cuadro 7/);
    expect(ok.riskLevel).toMatch(/«agua apta para consumo humano»/);
    const incompleto = calculateIRCA(muestra([ph(7), { name: "Plomo", value: 0.001, unit: "mg/L" }, turb(1)]))!;
    expect(incompleto.value).toBeNull();
    expect(JSON.stringify(incompleto)).not.toMatch(/apta/i);
  });

  it("el informe PDF imprime «Sin IRCA ordinario» donde iría el número, la frase base y la fecha de la norma", () => {
    const m = muestra([ph(7)]);
    const root = document.createElement("div");
    root.innerHTML = generateReportHTML(m, { IRCA: calculateIRCA(m)! });
    const text = root.textContent ?? "";
    expect(text).toContain("Sin IRCA ordinario");
    expect(text).toContain(IRCA_FRASE_BASE);
    expect(text).toContain(IRCA_NOTA_VIGENCIA);
    expect(text).not.toMatch(/NaN|null|undefined/);
    expect(text).not.toMatch(/cumplen con las normas aplicables|✅/);
    expect(text).not.toMatch(/apta para consumo|potable|agua segura/i);
  });

  it("la nota de vigencia lleva fecha y no promete que la norma no cambie", () => {
    expect(IRCA_NOTA_VIGENCIA).toMatch(/18-dic-2026/);
    expect(IRCA_NOTA_VIGENCIA).toMatch(/proyecto/);
    expect(IRCA_NOTA_VIGENCIA).not.toMatch(/no cambiar|inmutable|siempre vigente/i);
  });
});
