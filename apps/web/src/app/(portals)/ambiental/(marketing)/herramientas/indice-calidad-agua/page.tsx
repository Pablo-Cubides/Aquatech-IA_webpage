"use client";

import { useState } from "react";
import type { WaterSample, DataSource, Country } from "./types";
import DataSourceSelector from "./components/DataSourceSelector";
import ManualDataEntry from "./components/ManualDataEntry";
import { calculateIRCA, explainIRCACalculation, calculateMonthlyIRCA } from "./utils/calculate-irca";
import { calculateWQI, explainWQICalculation } from "./utils/calculate-wqi";
import { calculateDWQI, explainDWQICalculation } from "./utils/calculate-dwqi";
import { getIRCARiskCategory, IRCA_SCALE } from "./data/irca-parameters";
import { getWQICategory, WQI_SCALE } from "./data/wqi-parameters";
import { getDWQICategory, DWQI_SCALE } from "./data/dwqi-parameters";
import {
  parseCSV,
  csvToWaterSamplesDetailed,
  generateIRCAExampleCSV,
  generateWQIExampleCSV,
  generateDWQIExampleCSV,
  downloadCSV,
} from "./utils/csv-utils";
import { exportToPDF, printReport } from "./utils/pdf-export";
import { formatSampleDate } from "./utils/format-sample-date";
import type { CSVRow } from "./utils/csv-utils";
import IndexCard from "./components/IndexCard";

// Gris neutro para un valor sin categoría (nunca el color de una categoría inventada).
const NO_CATEGORY_COLOR = "#9ca3af";

type Step =
  | "select-source"
  | "input-data"
  | "view-results"
  | "compare";

export default function IndiceCalidadAguaPage() {
  const [currentStep, setCurrentStep] = useState<Step>("select-source");
  const [dataSource, setDataSource] = useState<DataSource | null>(null);
  const [selectedCountry, setSelectedCountry] = useState<Country>("Colombia");
  const [samples, setSamples] = useState<WaterSample[]>([]);
  const [currentSampleIndex, setCurrentSampleIndex] = useState(0);
  const [csvError, setCsvError] = useState<string | null>(null);

  // Manejador de selección de fuente
  const handleSourceSelected = (source: DataSource, country: Country) => {
    setDataSource(source);
    setSelectedCountry(country);
    setCsvError(null);
    setCurrentStep("input-data");
  };

  // Filas de un CSV/TXT o de un .xlsx → muestras, con validación de plausibilidad. Misma ruta para los tres formatos (RIG-013 T17).
  const processRows = (rows: CSVRow[]) => {
      const { samples: waterSamples, issues: valueIssues } = csvToWaterSamplesDetailed(rows);

      // Valores ilegibles: error visible, nunca un 0 silencioso (DOM-001 B2)
      if (valueIssues.length > 0) {
        const lines = valueIssues
          .slice(0, 3)
          .map((i) => `línea ${i.line}, "${i.parameter}" (${i.location}): "${i.raw}" — ${i.reason}`);
        setCsvError(
          `No se pudieron leer ${valueIssues.length} valor(es) del archivo; corríjalos y vuelva a cargarlo. Se aceptan decimales con coma o punto y valores censurados como "<0,1" (los campos con coma van entre comillas):\n• ${lines.join("\n• ")}${valueIssues.length > 3 ? `\n...y ${valueIssues.length - 3} más.` : ""}`
        );
        return;
      }

      if (waterSamples.length === 0) {
        setCsvError("El archivo CSV no contiene registros válidos o las columnas requeridas (fecha, ubicacion, parametro, valor, unidad).");
        return;
      }

      // Validar cada muestra
      const validationErrors: string[] = [];
      waterSamples.forEach((sample, sampleIdx) => {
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
          if (lowerName.includes("coliformes totales")) {
            coliformes = param.value;
          }
          if (lowerName.includes("escherichia coli") || lowerName.includes("e. coli")) {
            ecoli = param.value;
          }
        });

        if (coliformes !== null && ecoli !== null && ecoli > coliformes) {
          validationErrors.push(`Muestra "${sample.location}": Inconsistencia microbiológica. E. coli (${ecoli}) no puede ser mayor que Coliformes totales (${coliformes}).`);
        }
      });

      if (validationErrors.length > 0) {
        setCsvError(`Se encontraron errores en los datos del archivo CSV:\n• ${validationErrors.slice(0, 3).join("\n• ")}${validationErrors.length > 3 ? `\n...y ${validationErrors.length - 3} errores más.` : ""}`);
        return;
      }

      // Calcular índices para cada muestra
      const samplesWithIndices = waterSamples.map((sample) => ({
        ...sample,
        country: selectedCountry,
        indices: {
          IRCA: calculateIRCA(sample) || undefined,
          WQI: calculateWQI(sample) || undefined,
          DWQI: calculateDWQI(sample) || undefined,
        },
      }));

      setSamples(samplesWithIndices);
      setCurrentStep("view-results");
  };

  // Manejador de archivo: .csv/.txt se leen como texto; .xlsx como libro (solo valores, con límites; ver utils/xlsx-import.ts).
  const handleFileUpload = (event: React.ChangeEvent<HTMLInputElement>) => {
    const file = event.target.files?.[0];
    if (!file) return;

    setCsvError(null);
    const reader = new FileReader();
    if (/\.xlsx$/i.test(file.name)) {
      reader.onload = async (e) => {
        try {
          // OPS-003: el lector de Excel (y zod) se descargan solo al elegir un .xlsx; CSV y TXT nunca los cargan.
          const { readWaterXlsx } = await import("./utils/xlsx-import");
          processRows(await readWaterXlsx(e.target?.result as ArrayBuffer, file.name));
        } catch (error) {
          setCsvError(error instanceof Error && error.name === "XlsxImportError" ? error.message : "No se pudo leer el libro de Excel.");
        }
      };
      reader.onerror = () => setCsvError("No se pudo leer el archivo.");
      reader.readAsArrayBuffer(file);
      return;
    }
    reader.onload = (e) => processRows(parseCSV(e.target?.result as string));
    reader.readAsText(file);
  };

  // Renderizado condicional según el paso actual
  if (currentStep === "select-source") {
    return (
      <div className="min-h-screen bg-gray-50 py-8">
        <div className="max-w-7xl mx-auto px-4">
          <div className="text-center mb-8">
            <h1 className="text-4xl font-bold text-gray-900 mb-4">
              Calculadora de Índices de Calidad de Agua Potable
            </h1>
            <p className="text-lg text-gray-600">
              Calcule IRCA, WQI y DWQI a partir de datos de laboratorio
            </p>
          </div>

          <DataSourceSelector onSourceSelected={handleSourceSelected} />
        </div>
      </div>
    );
  }

  if (currentStep === "input-data") {
    if (dataSource === "csv") {
      return (
        <div className="min-h-screen bg-gray-50 py-8">
          <div className="max-w-4xl mx-auto px-4">
            <div className="bg-white rounded-lg shadow-lg p-8">
              <h2 className="text-2xl font-bold text-gray-900 mb-6">
                Cargar archivo CSV o Excel
              </h2>

              {csvError && (
                <div className="mb-6 p-4 bg-red-50 border-2 border-red-300 rounded-lg text-red-800 text-sm whitespace-pre-line flex items-start gap-3">
                  <span className="text-lg">⛔</span>
                  <div>
                    <h4 className="font-bold mb-1">Archivo rechazado por inconsistencias en los datos:</h4>
                    <p>{csvError}</p>
                  </div>
                </div>
              )}

              <div className="mb-6">
                <label className="block text-sm font-medium text-gray-700 mb-2">
                  Seleccione su archivo (.csv, .txt o .xlsx)
                </label>
                <input
                  type="file"
                  accept=".csv,.txt,.xlsx"
                  onChange={handleFileUpload}
                  className="block w-full text-sm text-gray-500 file:mr-4 file:py-2 file:px-4 file:rounded-md file:border-0 file:text-sm file:font-semibold file:bg-primary-50 file:text-primary-700 hover:file:bg-primary-100"
                />
              </div>

              <div className="bg-blue-50 border border-blue-200 rounded-lg p-4 mb-6">
                <h3 className="font-semibold text-blue-900 mb-2">
                  Formato esperado (CSV, TXT o Excel .xlsx):
                </h3>
                <code className="text-sm text-blue-800 block mb-4">
                  fecha,ubicacion,parametro,valor,unidad
                </code>
                <p className="text-xs text-blue-800 mb-4">
                  En Excel (.xlsx): una hoja llamada «Datos» (o la primera) con esos mismos encabezados en la fila 1. Se leen solo los
                  valores; las macros y las fórmulas no se ejecutan. Máximo 5 MB y 5000 filas.
                </p>
                
                <p className="text-sm text-blue-800 mb-3">
                  Descargue un ejemplo según el índice que desea calcular:
                </p>
                
                <div className="flex flex-wrap gap-2">
                  <button
                    onClick={() =>
                      downloadCSV(
                        generateIRCAExampleCSV(),
                        "ejemplo-IRCA-colombia.csv"
                      )
                    }
                    className="px-3 py-2 text-sm bg-green-600 text-white rounded-md hover:bg-green-700 font-medium"
                  >
                    📥 IRCA (Colombia)
                  </button>
                  <button
                    onClick={() =>
                      downloadCSV(
                        generateWQIExampleCSV(),
                        "ejemplo-WQI-rios.csv"
                      )
                    }
                    className="px-3 py-2 text-sm bg-blue-600 text-white rounded-md hover:bg-blue-700 font-medium"
                  >
                    📥 WQI (Ríos/NSF)
                  </button>
                  <button
                    onClick={() =>
                      downloadCSV(
                        generateDWQIExampleCSV(),
                        "ejemplo-DWQI.csv"
                      )
                    }
                    className="px-3 py-2 text-sm bg-purple-600 text-white rounded-md hover:bg-purple-700 font-medium"
                  >
                    📥 DWQI (agua potable)
                  </button>
                </div>
              </div>

              <button
                onClick={() => setCurrentStep("select-source")}
                className="text-gray-600 hover:text-gray-800"
              >
                ← Volver
              </button>
            </div>
          </div>
        </div>
      );
    }

    // Formulario de entrada manual
    return (
      <ManualDataEntry
        selectedCountry={selectedCountry}
        onBack={() => setCurrentStep("select-source")}
        onSubmit={(sample: WaterSample) => {
          // Calcular índices para la muestra
          const sampleWithIndices = {
            ...sample,
            country: selectedCountry,
            indices: {
              IRCA: calculateIRCA(sample) || undefined,
              WQI: calculateWQI(sample) || undefined,
              DWQI: calculateDWQI(sample) || undefined,
            },
          };
          setSamples([sampleWithIndices]);
          setCurrentStep("view-results");
        }}
      />
    );
  }

  if (currentStep === "view-results") {
    const currentSample = samples[currentSampleIndex];

    if (!currentSample) {
      return (
        <div className="min-h-screen bg-gray-50 py-8">
          <div className="max-w-4xl mx-auto px-4 text-center">
            <p className="text-gray-600">No hay muestras para mostrar</p>
            <button
              onClick={() => setCurrentStep("select-source")}
              className="mt-4 text-primary-600 hover:text-primary-700 font-medium"
            >
              ← Volver al inicio
            </button>
          </div>
        </div>
      );
    }

    return (
      <div className="min-h-screen bg-gray-50 py-8">
        <div className="max-w-7xl mx-auto px-4">
          {/* Header */}
          <div className="mb-6 flex items-center justify-between">
            <div>
              <h1 className="text-3xl font-bold text-gray-900">
                Resultados de Análisis
              </h1>
              <p className="text-gray-600">
                Muestra {currentSampleIndex + 1} de {samples.length}
              </p>
            </div>
            <div className="flex gap-2">
              <button
                onClick={() => setCurrentStep("select-source")}
                className="px-4 py-2 text-gray-600 hover:text-gray-800 border border-gray-300 rounded-md"
              >
                ← Nueva Consulta
              </button>
              <button
                onClick={async () => {
                  try {
                    await exportToPDF(currentSample, currentSample.indices || {});
                  } catch (error) {
                    // Fallback a impresión si falla
                    console.error("Error generando PDF:", error);
                    printReport(currentSample, currentSample.indices || {});
                  }
                }}
                className="px-4 py-2 bg-red-600 text-white rounded-md hover:bg-red-700"
              >
                📄 Exportar PDF
              </button>
            </div>
          </div>

          {/* Info de la muestra */}
          <div className="bg-white rounded-lg shadow p-6 mb-6">
            <h2 className="text-xl font-semibold text-gray-900 mb-4">
              Información de la Muestra
            </h2>
            <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
              <div>
                <span className="text-sm text-gray-500">Ubicación:</span>
                <p className="font-medium">{currentSample.location}</p>
              </div>
              <div>
                <span className="text-sm text-gray-500">Fecha:</span>
                <p className="font-medium">
                  {formatSampleDate(currentSample)}
                </p>
              </div>
              <div>
                <span className="text-sm text-gray-500">País:</span>
                <p className="font-medium">{currentSample.country}</p>
              </div>
              <div>
                <span className="text-sm text-gray-500">Parámetros:</span>
                <p className="font-medium">
                  {currentSample.parameters.length}
                </p>
              </div>
            </div>
          </div>

          {/* Navegación entre muestras */}
          {samples.length > 1 && (
            <div className="flex justify-center gap-2 mb-6">
              <button
                onClick={() =>
                  setCurrentSampleIndex(Math.max(0, currentSampleIndex - 1))
                }
                disabled={currentSampleIndex === 0}
                className="px-4 py-2 bg-white border rounded-md disabled:opacity-50"
              >
                ← Anterior
              </button>
              <span className="px-4 py-2">
                {currentSampleIndex + 1} / {samples.length}
              </span>
              <button
                onClick={() =>
                  setCurrentSampleIndex(
                    Math.min(samples.length - 1, currentSampleIndex + 1)
                  )
                }
                disabled={currentSampleIndex === samples.length - 1}
                className="px-4 py-2 bg-white border rounded-md disabled:opacity-50"
              >
                Siguiente →
              </button>
            </div>
          )}

          {/* IRCA mensual (Res. 2115, art. 14): promedio de los IRCA por muestra del mes. Un mes parcial no se clasifica. */}
          {calculateMonthlyIRCA(samples).length > 0 && (
            <div className="bg-white rounded-lg shadow p-4 mb-6 text-sm text-gray-700" data-testid="irca-mensual">
              <h3 className="font-semibold text-gray-900 mb-2">IRCA mensual (art. 14)</h3>
              <ul className="space-y-1">
                {calculateMonthlyIRCA(samples).map((m) => (
                  <li key={m.month}>
                    <strong>{m.month}:</strong>{" "}
                    {m.value === null
                      ? `sin IRCA mensual: ninguna de las ${m.totalSamples} muestra${m.totalSamples === 1 ? "" : "s"} tiene el análisis básico completo`
                      : m.partial
                        ? `IRCA mensual parcial: ${m.value.toFixed(2)} % sobre ${m.sampleCount} de ${m.totalSamples} muestras con análisis básico completo; sin clasificación del Cuadro 7`
                        : `${m.value.toFixed(2)}% — ${m.category} (${m.sampleCount} muestra${m.sampleCount === 1 ? "" : "s"})`}
                    {m.excluded.length > 0 && (
                      <ul className="ml-4 list-disc text-xs text-amber-800">
                        {m.excluded.map((e) => (
                          <li key={e.id}>
                            {e.location} ({e.id}): excluida, {e.motivo}
                          </li>
                        ))}
                      </ul>
                    )}
                  </li>
                ))}
              </ul>
              <p className="text-xs text-gray-500 mt-2">
                Promedio simple de los IRCA por muestra de las muestras cargadas del mes con análisis básico completo; las demás no se cuentan como 0 ni se
                omiten: se listan arriba. No verifica la frecuencia ni el número mínimo de muestras que exige la norma. Cargue solo muestras de un
                mismo sistema de suministro.
              </p>
            </div>
          )}

          {/* Tarjetas de Índices */}
          <div className="grid grid-cols-1 md:grid-cols-3 gap-6 mb-6">
            {/* IRCA */}
            {currentSample.indices?.IRCA && (
              <IndexCard
                type="IRCA"
                title="IRCA"
                scale={IRCA_SCALE}
                subtitle="Índice de Riesgo - Colombia"
                result={currentSample.indices.IRCA}
                color={
                  (currentSample.indices.IRCA.value !== null
                    ? getIRCARiskCategory(currentSample.indices.IRCA.value)?.color
                    : undefined) ?? NO_CATEGORY_COLOR
                }
                onExplain={() => {
                  if (currentSample.indices?.IRCA) {
                    const explanation = explainIRCACalculation(
                      currentSample,
                      currentSample.indices.IRCA
                    );
                    alert(explanation); // En producción usar un modal
                  }
                }}
              />
            )}

            {/* WQI */}
            {currentSample.indices?.WQI && (
              <IndexCard
                type="WQI"
                title="WQI"
                scale={WQI_SCALE}
                subtitle="NSF Water Quality Index"
                result={currentSample.indices.WQI}
                color={(currentSample.indices.WQI.value !== null ? getWQICategory(currentSample.indices.WQI.value)?.color : undefined) ?? NO_CATEGORY_COLOR}
                onExplain={() => {
                  if (currentSample.indices?.WQI) {
                    const explanation = explainWQICalculation(
                      currentSample,
                      currentSample.indices.WQI
                    );
                    alert(explanation);
                  }
                }}
              />
            )}

            {/* DWQI */}
            {currentSample.indices?.DWQI && (
              <IndexCard
                type="DWQI"
                title="DWQI"
                scale={DWQI_SCALE}
                subtitle="Drinking Water Quality Index"
                result={currentSample.indices.DWQI}
                color={(currentSample.indices.DWQI.value !== null ? getDWQICategory(currentSample.indices.DWQI.value)?.color : undefined) ?? NO_CATEGORY_COLOR}
                onExplain={() => {
                  if (currentSample.indices?.DWQI) {
                    const explanation = explainDWQICalculation(
                      currentSample,
                      currentSample.indices.DWQI
                    );
                    alert(explanation);
                  }
                }}
              />
            )}
          </div>

          {/* Detalles de parámetros */}
          <div className="bg-white rounded-lg shadow p-6">
            <h2 className="text-xl font-semibold text-gray-900 mb-4">
              Parámetros Medidos
            </h2>
            <div className="overflow-x-auto">
              <table className="min-w-full divide-y divide-gray-200">
                <thead className="bg-gray-50">
                  <tr>
                    <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase">
                      Parámetro
                    </th>
                    <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase">
                      Valor Medido
                    </th>
                    <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase">
                      Unidad
                    </th>
                  </tr>
                </thead>
                <tbody className="bg-white divide-y divide-gray-200">
                  {currentSample.parameters.map((param, idx) => (
                    <tr key={idx}>
                      <td className="px-6 py-4 whitespace-nowrap text-sm font-medium text-gray-900">
                        {param.name}
                      </td>
                      <td className="px-6 py-4 whitespace-nowrap text-sm text-gray-500">
                        {param.value}
                      </td>
                      <td className="px-6 py-4 whitespace-nowrap text-sm text-gray-500">
                        {param.unit}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>
        </div>
      </div>
    );
  }

  return null;
}
