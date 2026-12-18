/* eslint-disable @typescript-eslint/no-non-null-assertion */
/**
 * Entrada .xlsx del IRCA (B7) y caso T17 de RIG-013: los mismos datos en .csv, .txt y .xlsx dan el mismo resultado (19,35 %).
 * Datos ficticios; los libros se construyen en la prueba.
 */
import { describe, it, expect } from "vitest";
import * as XLSX from "xlsx";
import { parseCSV, csvToWaterSamplesDetailed } from "../csv-utils";
import { calculateIRCA } from "../calculate-irca";
import { readWaterXlsx, excelSerialToIso, XlsxImportError, XLSX_MAX_BYTES } from "../xlsx-import";
import { formatSampleDate } from "../format-sample-date";

// T2 de RIG-013: seis básicos, solo la turbiedad (8 UNT) fuera de límite → 15 / 77,5 = 19,35 %.
const T2 = [
  ["fecha", "ubicacion", "parametro", "valor", "unidad"],
  ["2026-12-01", "Acueducto ficticio", "Turbiedad", "8", "UNT"],
  ["2026-12-01", "Acueducto ficticio", "Color aparente", "5", "UPC"],
  ["2026-12-01", "Acueducto ficticio", "pH", "7", "unidades"],
  ["2026-12-01", "Acueducto ficticio", "Cloro residual libre", "0,5", "mg/L"],
  ["2026-12-01", "Acueducto ficticio", "Coliformes totales", "0", "UFC/100mL"],
  ["2026-12-01", "Acueducto ficticio", "Escherichia coli", "0", "UFC/100mL"],
];

function toCsv(rows: string[][]): string {
  return rows.map((r) => r.map((c) => (c.includes(",") ? `"${c}"` : c)).join(",")).join("\n");
}
function toXlsx(aoa: unknown[][], sheetName = "Datos", bookType: "xlsx" | "xls" | "xlsm" = "xlsx"): ArrayBuffer {
  const wb = XLSX.utils.book_new();
  XLSX.utils.book_append_sheet(wb, XLSX.utils.aoa_to_sheet(aoa), sheetName);
  return XLSX.write(wb, { type: "array", bookType }) as ArrayBuffer;
}
const ircaOf = (rows: ReturnType<typeof parseCSV>) => calculateIRCA({ ...csvToWaterSamplesDetailed(rows, "Colombia").samples[0], country: "Colombia" })!;

describe("T17: .csv, .txt y .xlsx con los datos de T2", () => {
  it("dan el mismo IRCA: 19,35 % (nivel medio)", async () => {
    const csv = ircaOf(parseCSV(toCsv(T2)));
    const txt = ircaOf(parseCSV(toCsv(T2).replace(/,/g, ";").replace('"0;5"', "0,5"))); // .txt separado por punto y coma
    const xlsx = ircaOf(await readWaterXlsx(toXlsx(T2), "datos.xlsx"));
    expect(csv.value).toBe(19.35);
    expect(txt.value).toBe(19.35);
    expect(xlsx.value).toBe(19.35);
    expect(xlsx.category).toBe(csv.category);
    expect(xlsx.scope!.status).toBe("ordinario");
  });

  it("el cloro «0,5» escrito como texto en la hoja se lee igual que en el CSV", async () => {
    const rows = await readWaterXlsx(toXlsx(T2), "datos.xlsx");
    expect(rows.find((r) => r.parametro === "Cloro residual libre")!.valor).toBe("0,5");
  });
});

describe("xlsx: solo valores, nunca fórmulas ni macros", () => {
  it("una celda de fórmula entra con su valor guardado, y la fórmula no se conserva ni se evalúa", async () => {
    const ws = XLSX.utils.aoa_to_sheet(T2);
    // Fórmula con un valor guardado distinto de lo que daría evaluarla: se debe usar el guardado.
    ws["D2"] = { t: "n", f: "1+1", v: 8 };
    const wb = XLSX.utils.book_new();
    XLSX.utils.book_append_sheet(wb, ws, "Datos");
    const bytes = XLSX.write(wb, { type: "array", bookType: "xlsx" }) as ArrayBuffer;
    const rows = await readWaterXlsx(bytes, "f.xlsx");
    expect(rows[0].valor).toBe("8");
    expect(JSON.stringify(rows)).not.toMatch(/1\+1/);
  });

  it("una fórmula sin valor guardado queda vacía (no se calcula) y se reporta como valor ilegible, no como 0", async () => {
    const ws = XLSX.utils.aoa_to_sheet(T2);
    ws["D2"] = { t: "n", f: "SUM(1,2)" } as XLSX.CellObject; // sin v
    const wb = XLSX.utils.book_new();
    XLSX.utils.book_append_sheet(wb, ws, "Datos");
    const rows = await readWaterXlsx(XLSX.write(wb, { type: "array", bookType: "xlsx" }) as ArrayBuffer, "f.xlsx");
    expect(rows[0].valor).toBe("");
    const { issues } = csvToWaterSamplesDetailed(rows);
    expect(issues).toHaveLength(1);
  });

  it("rechaza .xlsm (macros) y .xls antiguo por la extensión", async () => {
    await expect(readWaterXlsx(toXlsx(T2), "macros.xlsm")).rejects.toThrow(/Solo se aceptan libros \.xlsx/);
    await expect(readWaterXlsx(toXlsx(T2, "Datos", "xls"), "viejo.xls")).rejects.toThrow(/Solo se aceptan libros \.xlsx/);
  });

  it("un texto que empieza con «=» queda como texto: no se interpreta", async () => {
    const aoa = [...T2.map((r) => [...r])];
    aoa[1][1] = "=cmd|' /C calc'!A0";
    const rows = await readWaterXlsx(toXlsx(aoa), "x.xlsx");
    expect(rows[0].ubicacion).toBe("=cmd|' /C calc'!A0");
  });
});

describe("xlsx: validación en el borde (Zod, tamaño, hoja, columnas)", () => {
  it("un archivo que no es zip (un .csv renombrado) se rechaza sin pasarlo al lector", async () => {
    const fake = new TextEncoder().encode(toCsv(T2)).buffer as ArrayBuffer;
    await expect(readWaterXlsx(fake, "falso.xlsx")).rejects.toThrow(/no es un libro \.xlsx válido/);
  });

  it("vacío y demasiado grande", async () => {
    await expect(readWaterXlsx(new ArrayBuffer(0), "a.xlsx")).rejects.toThrow(/vacío/);
    await expect(readWaterXlsx(new ArrayBuffer(XLSX_MAX_BYTES + 1), "a.xlsx")).rejects.toThrow(/más de 5 MB/);
  });

  it("faltan columnas obligatorias: dice cuáles", async () => {
    const aoa = [["fecha", "parametro"], ["2026-12-01", "pH"]];
    await expect(readWaterXlsx(toXlsx(aoa), "a.xlsx")).rejects.toThrow(/faltan las columnas: ubicacion, valor/);
  });

  it("reconoce encabezados con tildes, mayúsculas y en inglés; usa la hoja «Datos» aunque no sea la primera", async () => {
    const wb = XLSX.utils.book_new();
    XLSX.utils.book_append_sheet(wb, XLSX.utils.aoa_to_sheet([["otra"], ["cosa"]]), "Portada");
    XLSX.utils.book_append_sheet(
      wb,
      XLSX.utils.aoa_to_sheet([["Fecha", "Ubicación", "Parámetro", "Valor", "Unidad"], ["2026-12-01", "P1", "pH", 7, "u"]]),
      "datos",
    );
    const rows = await readWaterXlsx(XLSX.write(wb, { type: "array", bookType: "xlsx" }) as ArrayBuffer, "a.xlsx");
    expect(rows).toEqual([{ fecha: "2026-12-01", ubicacion: "P1", parametro: "pH", valor: "7", unidad: "u" }]);
  });

  it("filas inválidas: error con la fila y el campo; celdas gigantes se rechazan", async () => {
    const malas = [T2[0], ["2026-12-01", "", "pH", "7", "u"], ["2026-12-01", "X".repeat(500), "pH", "7", "u"]];
    await expect(readWaterXlsx(toXlsx(malas), "a.xlsx")).rejects.toThrow(/2 fila\(s\) con datos inválidos: fila 2, ubicacion: falta la ubicación/);
  });

  it("los errores son XlsxImportError con mensaje presentable", async () => {
    await expect(readWaterXlsx(new ArrayBuffer(0), "a.xlsx")).rejects.toBeInstanceOf(XlsxImportError);
  });

  it("valores censurados y ceros llegan intactos al intérprete de valores", async () => {
    const aoa = [T2[0], ["2026-12-01", "P1", "Turbiedad", "<0,1", "UNT"], ["2026-12-01", "P1", "Cloro residual libre", 0, "mg/L"]];
    const { samples, issues } = csvToWaterSamplesDetailed(await readWaterXlsx(toXlsx(aoa), "a.xlsx"));
    expect(issues).toEqual([]);
    expect(samples[0].parameters).toEqual([
      { name: "Turbiedad", value: 0.1, unit: "UNT", censored: "<" },
      { name: "Cloro residual libre", value: 0, unit: "mg/L" },
    ]);
  });
});

describe("fechas de Excel", () => {
  it("un número de serie se convierte a YYYY-MM-DD", () => {
    expect(excelSerialToIso(46374)).toBe("2026-12-18");
    expect(excelSerialToIso(5)).toBeUndefined();
  });

  it("una columna de fecha con número de serie entra como YYYY-MM-DD", async () => {
    const aoa = [T2[0], [46374, "P1", "pH", 7, "u"]];
    const rows = await readWaterXlsx(toXlsx(aoa), "a.xlsx");
    expect(rows[0].fecha).toBe("2026-12-18");
  });
});

describe("la fecha de la muestra se muestra como dd/mm/aaaa (es-CO)", () => {
  it("2026-12-18 → 18/12/2026, nunca 12/18/2026", () => {
    expect(formatSampleDate({ sampleDate: "2026-12-18" })).toBe("18/12/2026");
    expect(formatSampleDate({ sampleDate: "2026-01-05" })).toBe("05/01/2026");
    expect(formatSampleDate({})).toBe("N/A");
  });
});
