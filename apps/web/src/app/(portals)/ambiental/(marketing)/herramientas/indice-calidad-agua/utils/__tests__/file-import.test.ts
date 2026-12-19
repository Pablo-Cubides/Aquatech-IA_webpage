/* eslint-disable @typescript-eslint/no-non-null-assertion */
/**
 * La ruta de archivo calcula la tarjeta IRCA por muestra igual que la carga manual (fallo visto en producción: con .csv y
 * .xlsx solo aparecían el mensual, el WQI y el DWQI). Datos ficticios; mismo caso T2 de RIG-013 (19,35 %).
 */
import { describe, it, expect } from "vitest";
import * as XLSX from "xlsx";
import { parseCSV } from "../csv-utils";
import { buildSamplesFromRows } from "../file-import";
import { readWaterXlsx } from "../xlsx-import";
import { generateReportHTML } from "../pdf-export";
import type { WaterSample } from "../../types";

const T2 = [
  ["fecha", "ubicacion", "parametro", "valor", "unidad"],
  ["2026-12-10", "PTAP prueba", "Turbiedad", "8", "UNT"],
  ["2026-12-10", "PTAP prueba", "Color aparente", "5", "UPC"],
  ["2026-12-10", "PTAP prueba", "pH", "7", "unidades"],
  ["2026-12-10", "PTAP prueba", "Cloro residual libre", "0,5", "mg/L"],
  ["2026-12-10", "PTAP prueba", "Coliformes totales", "0", "UFC/100mL"],
  ["2026-12-10", "PTAP prueba", "Escherichia coli", "0", "UFC/100mL"],
];
const csvText = T2.map((r) => r.map((c) => (c.includes(",") ? `"${c}"` : c)).join(",")).join("\n");

async function xlsxRows() {
  const wb = XLSX.utils.book_new();
  XLSX.utils.book_append_sheet(wb, XLSX.utils.aoa_to_sheet(T2), "Datos");
  return readWaterXlsx(XLSX.write(wb, { type: "array", bookType: "xlsx" }) as ArrayBuffer, "datos.xlsx");
}

function muestra(result: ReturnType<typeof buildSamplesFromRows>): WaterSample {
  if ("error" in result) throw new Error(result.error);
  return result.samples[0];
}

describe("ruta de archivo: tarjeta IRCA por muestra", () => {
  it.each([
    ["csv", async () => parseCSV(csvText)],
    ["xlsx", xlsxRows],
  ])("%s: la muestra trae el IRCA (19,35 %%, riesgo medio) y el país elegido", async (_name, load) => {
    const sample = muestra(buildSamplesFromRows(await load(), "Colombia"));
    expect(sample.country).toBe("Colombia");
    expect(sample.indices!.IRCA).toBeDefined();
    expect(sample.indices!.IRCA!.value).toBe(19.35);
    expect(sample.indices!.IRCA!.category).toBe("Riesgo medio");
    // El WQI y el DWQI siguen ahí (con su cobertura), como antes.
    expect(sample.indices!.WQI).toBeDefined();
    expect(sample.indices!.DWQI).toBeDefined();
  });

  it("el informe PDF de la ruta de archivo lleva la tarjeta del IRCA", async () => {
    const sample = muestra(buildSamplesFromRows(await xlsxRows(), "Colombia"));
    const root = document.createElement("div");
    root.innerHTML = generateReportHTML(sample, sample.indices!);
    const text = root.textContent ?? "";
    expect(text).toContain("IRCA");
    expect(text).toContain("19.35");
    expect(text).toContain("Riesgo medio");
  });

  it("con otro país no hay IRCA (la resolución es colombiana), sin error", () => {
    const sample = muestra(buildSamplesFromRows(parseCSV(csvText), "Internacional"));
    expect(sample.country).toBe("Internacional");
    expect(sample.indices!.IRCA).toBeUndefined();
  });
});

describe("ruta de archivo: validaciones que ya existían", () => {
  it("valor ilegible, archivo sin registros y E. coli mayor que coliformes se rechazan con mensaje", () => {
    const ilegible = buildSamplesFromRows(parseCSV("fecha,ubicacion,parametro,valor,unidad\n2026-12-10,P1,pH,abc,u"), "Colombia");
    expect("error" in ilegible && ilegible.error).toMatch(/No se pudieron leer 1 valor/);
    expect("error" in buildSamplesFromRows([], "Colombia")).toBe(true);
    const micro = buildSamplesFromRows(
      parseCSV("fecha,ubicacion,parametro,valor,unidad\n2026-12-10,P1,Coliformes totales,1,UFC\n2026-12-10,P1,Escherichia coli,5,UFC"),
      "Colombia",
    );
    expect("error" in micro && micro.error).toMatch(/Inconsistencia microbiológica/);
  });
});
