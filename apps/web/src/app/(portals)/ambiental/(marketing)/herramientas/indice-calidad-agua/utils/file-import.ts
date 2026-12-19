// Ruta de archivo (.csv, .txt, .xlsx): filas → muestras con sus índices. Sacada de page.tsx para poder probarla.
//
// Las muestras se crean ya con el país elegido: `calculateIRCA` solo calcula para Colombia, y antes se les calculaba el IRCA
// con el país por defecto de `csvToWaterSamplesDetailed` («Internacional») y se les cambiaba el país después. Resultado: con
// archivo la tarjeta IRCA por muestra (y su parte del PDF) salía vacía aunque el IRCA mensual sí se calculaba.

import type { Country, WaterSample } from "../types";
import { csvToWaterSamplesDetailed, type CSVRow } from "./csv-utils";
import { calculateIRCA } from "./calculate-irca";
import { calculateWQI } from "./calculate-wqi";
import { calculateDWQI } from "./calculate-dwqi";

export type FileImportResult = { samples: WaterSample[] } | { error: string };

export function buildSamplesFromRows(rows: CSVRow[], country: Country): FileImportResult {
  const { samples: waterSamples, issues: valueIssues } = csvToWaterSamplesDetailed(rows, country);

  // Valores ilegibles: error visible, nunca un 0 silencioso (DOM-001 B2)
  if (valueIssues.length > 0) {
    const lines = valueIssues
      .slice(0, 3)
      .map((i) => `línea ${i.line}, "${i.parameter}" (${i.location}): "${i.raw}" — ${i.reason}`);
    return {
      error: `No se pudieron leer ${valueIssues.length} valor(es) del archivo; corríjalos y vuelva a cargarlo. Se aceptan decimales con coma o punto y valores censurados como "<0,1" (los campos con coma van entre comillas):\n• ${lines.join("\n• ")}${valueIssues.length > 3 ? `\n...y ${valueIssues.length - 3} más.` : ""}`,
    };
  }

  if (waterSamples.length === 0) {
    return { error: "El archivo no contiene registros válidos o las columnas requeridas (fecha, ubicacion, parametro, valor, unidad)." };
  }

  // Validar cada muestra
  const validationErrors: string[] = [];
  waterSamples.forEach((sample) => {
    let coliformes: number | null = null;
    let ecoli: number | null = null;

    sample.parameters.forEach((param) => {
      const lowerName = param.name.toLowerCase();
      // Negativos
      if (param.value < 0) {
        validationErrors.push(`Muestra "${sample.location}": ${param.name} tiene un valor negativo (${param.value} ${param.unit}).`);
      }
      // pH
      if (lowerName === "ph" && (param.value < 0 || param.value > 14)) {
        validationErrors.push(`Muestra "${sample.location}": pH fuera de rango físico (${param.value}). Debe estar entre 0 y 14.`);
      }
      if (lowerName.includes("coliformes totales")) coliformes = param.value;
      if (lowerName.includes("escherichia coli") || lowerName.includes("e. coli")) ecoli = param.value;
    });

    if (coliformes !== null && ecoli !== null && ecoli > coliformes) {
      validationErrors.push(
        `Muestra "${sample.location}": Inconsistencia microbiológica. E. coli (${ecoli}) no puede ser mayor que Coliformes totales (${coliformes}).`,
      );
    }
  });

  if (validationErrors.length > 0) {
    return {
      error: `Se encontraron errores en los datos del archivo:\n• ${validationErrors.slice(0, 3).join("\n• ")}${validationErrors.length > 3 ? `\n...y ${validationErrors.length - 3} errores más.` : ""}`,
    };
  }

  // Calcular índices para cada muestra (ya con el país elegido)
  return {
    samples: waterSamples.map((sample) => ({
      ...sample,
      indices: {
        IRCA: calculateIRCA(sample) || undefined,
        WQI: calculateWQI(sample) || undefined,
        DWQI: calculateDWQI(sample) || undefined,
      },
    })),
  };
}
