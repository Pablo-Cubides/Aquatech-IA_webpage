/**
 * El informe de agua trata los datos importados como DATOS (A5, plan de cierre 2026).
 * Entradas de ataque ficticias en cada campo que viene de un CSV/TXT: ninguna debe crear elementos ni manejadores.
 */
import { describe, expect, it } from "vitest";
import type { IndexResult, WaterSample } from "../../types";
import { generateReportHTML } from "../pdf-export";

const XSS = `<img src=x onerror="window.__pwned=1"><script>window.__pwned=2</script>"><svg onload=window.__pwned=3>`;

const irca: IndexResult = {
  value: 19.35,
  category: XSS,
  riskLevel: XSS,
  calculationDate: new Date("2026-12-18T12:00:00Z"),
  details: [{ parameter: XSS, measuredValue: XSS as unknown as number, unit: XSS, standardDisplay: XSS, complies: false }],
};

const sample: WaterSample = {
  id: "ficticio-1",
  sampleDate: XSS,
  location: XSS,
  country: XSS as unknown as WaterSample["country"],
  parameters: [{ name: XSS, value: XSS as unknown as number, unit: XSS }],
};

function parse(html: string): HTMLElement {
  const root = document.createElement("div");
  root.innerHTML = html;
  return root;
}

describe("generateReportHTML (agua): datos importados como texto", () => {
  const html = generateReportHTML(sample, { IRCA: irca, WQI: irca, DWQI: irca });
  const root = parse(html);

  it("no crea elementos script ni svg ni imágenes inyectadas", () => {
    expect(root.querySelectorAll("script, svg").length).toBe(0);
    // La única imagen es el logo del propio informe.
    expect(root.querySelectorAll("img").length).toBe(1);
    expect(root.querySelector("img")?.getAttribute("src")).toBe("/images/portal-ambiental/logo-ia-sin-fondo.png");
  });

  it("ningún elemento lleva manejadores inline (on…)", () => {
    const withHandlers = [...root.querySelectorAll("*")].filter((el) => [...el.attributes].some((a) => a.name.toLowerCase().startsWith("on")));
    expect(withHandlers).toEqual([]);
  });

  it("el texto malicioso aparece como texto visible, no como marcado", () => {
    expect(root.textContent).toContain('<img src=x onerror="window.__pwned=1">');
    expect(root.textContent).toContain("<script>window.__pwned=2</script>");
  });

  it("el marcado fijo del informe sigue ahí (tabla, tarjetas, detalle)", () => {
    expect(root.querySelectorAll("table tbody tr").length).toBe(1);
    expect(root.querySelectorAll("li").length).toBe(1);
    expect(root.textContent).toContain("Reporte de Calidad de Agua");
  });
});

describe("generateReportHTML (agua): una muestra normal no cambia", () => {
  it("conserva ubicación, parámetros y valores legibles", () => {
    const normal: WaterSample = {
      id: "ficticio-2",
      sampleDate: "2026-12-01",
      location: "Pozo A & B – 'norte'",
      country: "Colombia" as unknown as WaterSample["country"],
      parameters: [{ name: "pH", value: 7, unit: "unidades" }],
    };
    const text = parse(generateReportHTML(normal, {})).textContent ?? "";
    expect(text).toContain("Pozo A & B – 'norte'");
    expect(text).toContain("pH");
    expect(text).toContain("unidades");
  });
});
