// Lectura de un libro .xlsx de datos de calidad de agua (A3/B7, RIG-013 T17).
//
// Solo VALORES: no se ejecutan fórmulas ni macros (SheetJS no evalúa fórmulas; aquí además no se lee `bookVBA` ni se acepta
// .xlsm/.xls) y una celda de fórmula entra con su valor guardado, si lo tiene. El archivo se valida en el borde con Zod:
// tamaño, hoja, columnas obligatorias y forma de cada fila. Lo que devuelve son las mismas filas que `parseCSV`, así que el
// resto del cálculo no sabe de dónde vinieron los datos.
import { z } from "zod";
import type { CSVRow } from "./csv-utils";

export const XLSX_MAX_BYTES = 5 * 1024 * 1024; // 5 MB
export const XLSX_MAX_ROWS = 5000;
export const XLSX_MAX_COLUMNS = 30;
export const XLSX_MAX_SHEETS = 20;
const CELL_MAX_CHARS = 200;

/** Error de lectura con un mensaje que se puede mostrar tal cual al usuario. */
export class XlsxImportError extends Error {
  constructor(message: string) {
    super(message);
    this.name = "XlsxImportError";
  }
}

/** Nombre de columna sin tildes, mayúsculas ni espacios, para reconocer «Ubicación», «ubicacion», «UBICACION »… */
function normalizeHeader(value: unknown): string {
  return String(value ?? "")
    .normalize("NFD")
    .replace(/[̀-ͯ]/g, "")
    .toLowerCase()
    .trim();
}

const HEADER_ALIASES: Record<string, string> = {
  fecha: "fecha", date: "fecha",
  ubicacion: "ubicacion", location: "ubicacion", lugar: "ubicacion",
  parametro: "parametro", parameter: "parametro",
  valor: "valor", value: "valor",
  unidad: "unidad", unit: "unidad",
};

const REQUIRED_COLUMNS = ["fecha", "ubicacion", "parametro", "valor"] as const;

const cell = (max = CELL_MAX_CHARS) => z.string().max(max, `más de ${max} caracteres`);
/** Forma de cada fila ya con celdas convertidas a texto (el valor se interpreta después con `parseLabValue`). */
export const xlsxRowSchema = z.object({
  fecha: cell(40).min(1, "falta la fecha"),
  ubicacion: cell().min(1, "falta la ubicación"),
  parametro: cell().min(1, "falta el parámetro"),
  valor: cell(60),
  unidad: cell(40).default(""),
});

/** Número de serie de Excel (días desde 1899-12-30) → `YYYY-MM-DD`, solo para fechas plausibles (1950–2100). */
export function excelSerialToIso(serial: number): string | undefined {
  if (!Number.isFinite(serial) || serial < 18264 || serial > 73415) return undefined;
  const ms = Date.UTC(1899, 11, 30) + Math.floor(serial) * 86_400_000;
  return new Date(ms).toISOString().slice(0, 10);
}

function cellToText(value: unknown, isDateColumn: boolean): string {
  if (value === null || value === undefined) return "";
  if (typeof value === "number") {
    if (isDateColumn) return excelSerialToIso(value) ?? String(value);
    return String(value);
  }
  if (value instanceof Date) return value.toISOString().slice(0, 10);
  return String(value).trim();
}

/**
 * Lee el libro y devuelve las filas como lo haría `parseCSV`. Lanza `XlsxImportError` si el archivo no es un .xlsx válido,
 * es demasiado grande o no tiene las columnas esperadas.
 */
export async function readWaterXlsx(buffer: ArrayBuffer, fileName = "archivo.xlsx"): Promise<CSVRow[]> {
  if (!/\.xlsx$/i.test(fileName)) {
    throw new XlsxImportError("Solo se aceptan libros .xlsx (no .xls ni .xlsm con macros). Guarde el archivo como .xlsx o .csv.");
  }
  if (buffer.byteLength === 0) throw new XlsxImportError("El archivo está vacío.");
  if (buffer.byteLength > XLSX_MAX_BYTES) {
    throw new XlsxImportError(`El archivo pesa más de ${XLSX_MAX_BYTES / 1024 / 1024} MB; divídalo en varios.`);
  }
  // Un .xlsx es un zip: empieza por «PK». Cualquier otra cosa (un .xls antiguo, un .csv renombrado) no se entrega al lector.
  const head = new Uint8Array(buffer.slice(0, 4));
  if (head[0] !== 0x50 || head[1] !== 0x4b) {
    throw new XlsxImportError("El archivo no es un libro .xlsx válido.");
  }

  // OPS-002: el lector se descarga al subir un archivo, no al cargar la página.
  const XLSX = await import("xlsx");
  let workbook;
  try {
    workbook = XLSX.read(buffer, {
      type: "array",
      cellFormula: false, // no se conserva la fórmula, solo el valor guardado
      cellHTML: false,
      cellStyles: false,
      cellNF: false,
      bookVBA: false, // no se lee el proyecto de macros
      sheetRows: XLSX_MAX_ROWS + 2,
    });
  } catch {
    throw new XlsxImportError("No se pudo leer el libro: el archivo está dañado o no es un .xlsx.");
  }

  if (workbook.SheetNames.length === 0) throw new XlsxImportError("El libro no tiene hojas.");
  if (workbook.SheetNames.length > XLSX_MAX_SHEETS) {
    throw new XlsxImportError(`El libro tiene más de ${XLSX_MAX_SHEETS} hojas; deje solo la de datos.`);
  }
  // La hoja de datos: «Datos» si existe; si no, la primera.
  const sheetName = workbook.SheetNames.find((n) => normalizeHeader(n) === "datos") ?? workbook.SheetNames[0];
  const matrix = XLSX.utils.sheet_to_json<unknown[]>(workbook.Sheets[sheetName], {
    header: 1,
    raw: true,
    blankrows: false,
    defval: "",
  });
  if (matrix.length < 2) throw new XlsxImportError(`La hoja «${sheetName}» no tiene datos (se espera una fila de encabezado y al menos una de datos).`);
  if (matrix.length - 1 > XLSX_MAX_ROWS) throw new XlsxImportError(`La hoja tiene más de ${XLSX_MAX_ROWS} filas de datos; divídala en varios archivos.`);

  const headerRow = matrix[0];
  if (headerRow.length > XLSX_MAX_COLUMNS) throw new XlsxImportError(`La hoja tiene más de ${XLSX_MAX_COLUMNS} columnas.`);
  const columns = headerRow.map((h) => HEADER_ALIASES[normalizeHeader(h)] ?? null);
  const missing = REQUIRED_COLUMNS.filter((c) => !columns.includes(c));
  if (missing.length > 0) {
    throw new XlsxImportError(
      `A la hoja «${sheetName}» le faltan las columnas: ${missing.join(", ")}. Se esperan: fecha, ubicacion, parametro, valor y unidad.`,
    );
  }

  const rows: CSVRow[] = [];
  const problems: string[] = [];
  matrix.slice(1).forEach((raw, i) => {
    const line = i + 2; // la cabecera es la fila 1
    const candidate: Record<string, string> = {};
    columns.forEach((col, idx) => {
      if (col) candidate[col] = cellToText(raw[idx], col === "fecha");
    });
    if (Object.values(candidate).every((v) => v === "")) return; // fila vacía
    const parsed = xlsxRowSchema.safeParse(candidate);
    if (!parsed.success) {
      const issue = parsed.error.issues[0];
      problems.push(`fila ${line}, ${String(issue.path[0] ?? "fila")}: ${issue.message}`);
      return;
    }
    rows.push({ ...parsed.data });
  });

  if (problems.length > 0) {
    const shown = problems.slice(0, 3).join("; ");
    throw new XlsxImportError(`El libro tiene ${problems.length} fila(s) con datos inválidos: ${shown}${problems.length > 3 ? `; y ${problems.length - 3} más` : ""}.`);
  }
  if (rows.length === 0) throw new XlsxImportError(`La hoja «${sheetName}» no tiene filas de datos.`);
  return rows;
}
