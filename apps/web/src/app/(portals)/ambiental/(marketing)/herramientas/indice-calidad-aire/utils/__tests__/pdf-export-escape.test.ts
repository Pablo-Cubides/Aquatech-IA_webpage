/**
 * El informe de aire trata los datos como DATOS (A5, plan de cierre 2026): entradas de ataque ficticias, sin manejadores inline.
 */
import { describe, expect, it } from "vitest";
import type { AQIResult } from "../../types";
import { generateReportHTML } from "../pdf-export";

const XSS = `<img src=x onerror="window.__pwned=1"><script>window.__pwned=2</script>"><svg onload=window.__pwned=3>`;
const BAD_COLOR = `red;background:url(javascript:alert(1))" onmouseover="window.__pwned=4`;

const category = { min: 0, max: 50, name: XSS, shortName: "x", color: BAD_COLOR, healthMessage: XSS, actions: XSS } as unknown as AQIResult["category"];

const result = {
  profileId: "who",
  profileName: XSS,
  index: 42,
  category,
  criticalPollutant: "pm25",
  criticalPollutantName: XSS,
  subIndices: [{ pollutantId: "pm25", pollutantName: XSS, concentration: XSS, unit: XSS, subIndex: 42, category }],
  missingPollutants: [XSS],
  measurement: {},
  calculatedAt: "2026-12-18T12:00:00Z",
} as unknown as AQIResult;

function parse(html: string): HTMLElement {
  const root = document.createElement("div");
  root.innerHTML = html;
  return root;
}

describe("generateReportHTML (aire): datos importados como texto", () => {
  const html = generateReportHTML([result]);
  const root = parse(html);

  it("no crea elementos script ni svg ni imágenes inyectadas", () => {
    expect(root.querySelectorAll("script, svg").length).toBe(0);
    expect(root.querySelectorAll("img").length).toBe(1);
    expect(root.querySelector("img")?.getAttribute("src")).toBe("/images/portal-ambiental/logo-ia-sin-fondo.png");
  });

  it("ningún elemento lleva manejadores inline (on…), ni siquiera por un color malicioso", () => {
    const withHandlers = [...root.querySelectorAll("*")].filter((el) => [...el.attributes].some((a) => a.name.toLowerCase().startsWith("on")));
    expect(withHandlers).toEqual([]);
    expect(html).not.toContain("javascript:");
  });

  it("el texto malicioso aparece como texto visible", () => {
    expect(root.textContent).toContain("<script>window.__pwned=2</script>");
  });

  it("un color de categoría legítimo se conserva", () => {
    const ok = { ...result, category: { ...category, name: "Buena", color: "#22c55e", healthMessage: "ok", actions: "ok" } } as unknown as AQIResult;
    expect(generateReportHTML([ok])).toContain("#22c55e");
  });
});
