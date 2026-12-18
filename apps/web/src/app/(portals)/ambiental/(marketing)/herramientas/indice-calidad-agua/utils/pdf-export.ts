// Utilidades para exportar el reporte de calidad de agua a PDF
// Usando html2canvas y jspdf para generar el PDF

import type { jsPDF } from "jspdf";
import type { WaterSample, IndexResult, IndexType } from "../types";
import { escapeHtml, safeFileNamePart } from "@/lib/escape-html";
import { formatSampleDate } from "./format-sample-date";
import { IRCA_FRASE_BASE, IRCA_NOTA_VIGENCIA } from "../data/irca-scope";
import { coverageHeadline, coverageShort, headlineValue, resultColor } from "./index-presentation";

/**
 * Pega una imagen de la página completa repartiéndola en tantas hojas A4 como hagan falta.
 * Antes se metía entera en UNA hoja: con muchos parámetros el informe se cortaba por abajo y
 * entregaba datos incompletos sin avisar. Cada hoja muestra la franja que le corresponde (la
 * imagen se desplaza hacia arriba y la hoja recorta lo que sobra).
 * Devuelve el número de hojas.
 */
export function addPaginatedImage(
  pdf: jsPDF,
  imgData: string,
  canvasWidth: number,
  canvasHeight: number,
  headerLines: string[] = [],
): number {
  const pageWidth = pdf.internal.pageSize.getWidth();
  const pageHeight = pdf.internal.pageSize.getHeight();
  const imgHeight = (canvasHeight * pageWidth) / canvasWidth;

  // Encabezado de cobertura en CADA hoja con resultado (RIG-013 §1.4): reserva una franja arriba y reparte el contenido en el resto.
  const lines = headerLines.filter(Boolean);
  const headerHeight = lines.length > 0 ? 4 + lines.length * 3.5 : 0;
  const usable = pageHeight - headerHeight;
  const pages = Math.max(1, Math.ceil(imgHeight / usable - 1e-3));

  for (let page = 0; page < pages; page++) {
    if (page > 0) pdf.addPage();
    pdf.addImage(imgData, "PNG", 0, headerHeight - page * usable, pageWidth, imgHeight);
    if (headerHeight > 0) {
      // La franja tapa lo que asoma de la hoja anterior y lleva la cobertura.
      pdf.setFillColor(255, 255, 255);
      pdf.rect(0, 0, pageWidth, headerHeight, "F");
      pdf.setFontSize(7);
      pdf.setTextColor(55, 65, 81);
      lines.forEach((line, i) => pdf.text(line, 8, 5 + i * 3.5, { maxWidth: pageWidth - 16 }));
    }
  }
  return pages;
}

/**
 * Genera y descarga un PDF con el reporte de calidad de agua
 */
export async function exportToPDF(
  sample: WaterSample,
  indices: {
    IRCA?: IndexResult;
    WQI?: IndexResult;
    DWQI?: IndexResult;
  }
): Promise<void> {
  // Crear el contenido HTML del reporte
  const reportHTML = generateReportHTML(sample, indices);
  
  // Crear un contenedor temporal
  const container = document.createElement("div");
  container.innerHTML = reportHTML;
  container.style.position = "absolute";
  container.style.left = "-9999px";
  container.style.top = "0";
  container.style.width = "210mm"; // A4 width
  hideBrokenImages(container);
  document.body.appendChild(container);

  try {
    // Importar dinámicamente las librerías
    const html2canvas = (await import("html2canvas")).default;
    const { jsPDF } = await import("jspdf");

    // Capturar el contenido como imagen
    const canvas = await html2canvas(container, {
      scale: 2,
      useCORS: true,
      logging: false,
    });

    // Crear el PDF
    const pdf = new jsPDF({
      orientation: "portrait",
      unit: "mm",
      format: "a4",
      compress: true,
    });

    const headerLines = [
      coverageShort("IRCA", indices.IRCA ?? ({} as IndexResult)),
      coverageShort("WQI", indices.WQI ?? ({} as IndexResult)),
      coverageShort("DWQI", indices.DWQI ?? ({} as IndexResult)),
    ].filter((_, i) => [indices.IRCA, indices.WQI, indices.DWQI][i]);
    addPaginatedImage(pdf, canvas.toDataURL("image/png"), canvas.width, canvas.height, headerLines);

    // Descargar
    const fileName = `Reporte-Calidad-Agua-${safeFileNamePart(sample.location)}-${new Date().toISOString().split("T")[0]}.pdf`;
    pdf.save(fileName);
  } finally {
    // Limpiar el contenedor temporal
    document.body.removeChild(container);
  }
}

/**
 * Genera el HTML del reporte para convertir a PDF
 */
export function generateReportHTML(
  sample: WaterSample,
  indices: {
    IRCA?: IndexResult;
    WQI?: IndexResult;
    DWQI?: IndexResult;
  }
): string {
  const dateStr = escapeHtml(sample.sampleDate || sample.date ? formatSampleDate(sample) : new Date().toLocaleDateString("es-CO"));

  return `
    <div style="font-family: Arial, sans-serif; padding: 40px; background: white; color: #333;">
      <!-- Header con Logo -->
      <div style="text-align: center; margin-bottom: 30px; border-bottom: 3px solid #10b981; padding-bottom: 20px;">
        <img 
          src="/images/portal-ambiental/logo-ia-sin-fondo.png" 
          alt="AquatechIA" 
          style="height: 80px; margin-bottom: 15px;"
        />
        <h1 style="margin: 10px 0 5px 0; color: #1f2937; font-size: 24px;">
          Reporte de Calidad de Agua
        </h1>
        <p style="color: #6b7280; margin: 0; font-size: 12px;">
          Generado el ${new Date().toLocaleString()}
        </p>
      </div>

      <!-- Información de la Muestra -->
      <div style="margin-bottom: 25px; background: #f3f4f6; padding: 15px; border-radius: 8px;">
        <h2 style="margin: 0 0 15px 0; color: #1f2937; font-size: 16px; border-bottom: 1px solid #d1d5db; padding-bottom: 8px;">
          📋 Información de la Muestra
        </h2>
        <div style="display: grid; grid-template-columns: 1fr 1fr; gap: 10px;">
          <div>
            <strong style="color: #6b7280; font-size: 11px;">Ubicación:</strong>
            <p style="margin: 2px 0 0 0; font-size: 14px;">${escapeHtml(sample.location)}</p>
          </div>
          <div>
            <strong style="color: #6b7280; font-size: 11px;">Fecha de Muestreo:</strong>
            <p style="margin: 2px 0 0 0; font-size: 14px;">${dateStr}</p>
          </div>
          <div>
            <strong style="color: #6b7280; font-size: 11px;">País:</strong>
            <p style="margin: 2px 0 0 0; font-size: 14px;">${escapeHtml(sample.country)}</p>
          </div>
          <div>
            <strong style="color: #6b7280; font-size: 11px;">Parámetros Analizados:</strong>
            <p style="margin: 2px 0 0 0; font-size: 14px;">${sample.parameters.length}</p>
          </div>
        </div>
      </div>

      <!-- Parámetros Medidos -->
      <div style="margin-bottom: 25px;">
        <h2 style="margin: 0 0 15px 0; color: #1f2937; font-size: 16px; border-bottom: 1px solid #d1d5db; padding-bottom: 8px;">
          📊 Parámetros Analizados
        </h2>
        <table style="width: 100%; border-collapse: collapse; font-size: 12px;">
          <thead>
            <tr style="background: #e5e7eb;">
              <th style="padding: 8px; text-align: left; border: 1px solid #d1d5db;">Parámetro</th>
              <th style="padding: 8px; text-align: center; border: 1px solid #d1d5db;">Valor</th>
              <th style="padding: 8px; text-align: center; border: 1px solid #d1d5db;">Unidad</th>
            </tr>
          </thead>
          <tbody>
            ${sample.parameters
              .map(
                (param, index) => `
              <tr style="background: ${index % 2 === 0 ? "#f9fafb" : "white"};">
                <td style="padding: 6px 8px; border: 1px solid #d1d5db;">${escapeHtml(param.name)}</td>
                <td style="padding: 6px 8px; text-align: center; border: 1px solid #d1d5db;">${escapeHtml(param.value)}</td>
                <td style="padding: 6px 8px; text-align: center; border: 1px solid #d1d5db;">${escapeHtml(param.unit)}</td>
              </tr>
            `
              )
              .join("")}
          </tbody>
        </table>
      </div>

      <!-- Índices Calculados -->
      <div style="margin-bottom: 25px;">
        <h2 style="margin: 0 0 15px 0; color: #1f2937; font-size: 16px; border-bottom: 1px solid #d1d5db; padding-bottom: 8px;">
          📈 Índices de Calidad Calculados
        </h2>
        <div style="display: grid; grid-template-columns: repeat(3, 1fr); gap: 15px;">
          ${indices.IRCA ? generateIndexCard("IRCA", "IRCA", "Resolución 2115 Colombia", indices.IRCA) : ""}
          ${indices.IRCA?.scope ? generateIRCAScopeBlock(indices.IRCA.scope) : ""}
          ${indices.WQI ? generateIndexCard("WQI", "WQI", "NSF Water Quality Index", indices.WQI) : ""}
          ${indices.DWQI ? generateIndexCard("DWQI", "DWQI", "Drinking Water Quality Index", indices.DWQI) : ""}
        </div>
      </div>

      ${generateIndexDetails(indices)}

      <!-- Footer -->
      <div style="margin-top: 30px; padding-top: 15px; border-top: 1px solid #d1d5db; text-align: center; color: #9ca3af; font-size: 10px;">
        <p style="margin: 0;">
          Reporte generado automáticamente por AquatechIA | aquatechia.com
        </p>
        <p style="margin: 5px 0 0 0;">
          Este documento es informativo. Para fines legales, consulte con un laboratorio acreditado.
        </p>
      </div>
    </div>
  `;
}

/**
 * Genera una tarjeta de índice para el PDF
 */
function generateIndexCard(type: IndexType, name: string, subtitle: string, result: IndexResult): string {
  const getColor = (category: string): string => {
    const lowerCategory = category.toLowerCase();
    if (lowerCategory.includes("sin riesgo") || lowerCategory.includes("excelente")) return "#22c55e";
    if (lowerCategory.includes("bajo") || lowerCategory.includes("buena")) return "#84cc16";
    if (lowerCategory.includes("medio") || lowerCategory.includes("media") || lowerCategory.includes("pobre")) return "#eab308";
    if (lowerCategory.includes("alto") || lowerCategory.includes("mala")) return "#f97316";
    return "#ef4444";
  };

  // Un resultado incompleto o parcial no usa el color de su categoría (RIG-013 §1.4).
  const color = resultColor(type, result, getColor(result.category));
  const hasValue = result.value !== null;

  return `
    <div style="background: white; border: 2px solid ${color}; border-radius: 8px; padding: 15px; text-align: center;">
      <h3 style="margin: 0 0 3px 0; font-size: 18px; color: #1f2937;">${name}</h3>
      <p style="margin: 0 0 10px 0; font-size: 10px; color: #6b7280;">${subtitle}</p>
      <p style="margin: 0 0 8px 0; font-size: 10px; font-weight: 600; color: #1f2937; text-align: left;">${escapeHtml(coverageHeadline(type, result))}</p>
      <div style="font-size: ${hasValue ? 32 : 20}px; font-weight: bold; color: ${color}; margin: 10px 0;">
        ${escapeHtml(headlineValue(result))}
      </div>
      ${
        hasValue
          ? `<div style="display: inline-block; background: ${color}20; color: ${color}; padding: 4px 12px; border-radius: 20px; font-size: 11px; font-weight: 600;">
        ${escapeHtml(result.category)}
      </div>`
          : ""
      }
      ${result.riskLevel ? `<p style="margin: 10px 0 0 0; font-size: 11px; color: #6b7280;">${escapeHtml(result.riskLevel)}</p>` : ""}
    </div>
  `;
}

/**
 * Genera los detalles de cumplimiento de cada índice
 */
function generateIndexDetails(indices: {
  IRCA?: IndexResult;
  WQI?: IndexResult;
  DWQI?: IndexResult;
}): string {
  const details: string[] = [];

  if (indices.IRCA && indices.IRCA.details.length > 0) {
    const nonCompliant = indices.IRCA.details.filter(d => !d.complies);
    if (nonCompliant.length > 0) {
      details.push(`
        <div style="margin-bottom: 15px; background: #fef2f2; border: 1px solid #fecaca; border-radius: 8px; padding: 12px;">
          <h4 style="margin: 0 0 8px 0; color: #991b1b; font-size: 13px;">
            ⚠️ Parámetros IRCA que NO cumplen (${nonCompliant.length}):
          </h4>
          <ul style="margin: 0; padding-left: 20px; font-size: 12px; color: #7f1d1d;">
            ${nonCompliant.map(d => `<li>${escapeHtml(d.parameter)}: ${escapeHtml(d.measuredValue)} ${escapeHtml(d.unit)} (Límite: ${escapeHtml(d.standardDisplay || d.standard)})</li>`).join("")}
          </ul>
        </div>
      `);
    }
  }

  if (details.length === 0) {
    details.push(`
      <div style="background: #f9fafb; border: 1px solid #e5e7eb; border-radius: 8px; padding: 12px; text-align: center;">
        <p style="margin: 0; color: #374151; font-size: 13px;">
          Ninguno de los parámetros ingresados que entra al IRCA superó su valor límite. Esto no dice nada sobre las características que no se ingresaron.
        </p>
      </div>
    `);
  }

  return details.join("");
}

/**
 * Versión simplificada que usa window.print() si las librerías no están disponibles
 */
export function printReport(
  sample: WaterSample,
  indices: {
    IRCA?: IndexResult;
    WQI?: IndexResult;
    DWQI?: IndexResult;
  }
): void {
  const reportHTML = generateReportHTML(sample, indices);

  const printWindow = window.open("", "_blank");
  if (printWindow) {
    // Sin document.write: el documento se arma con el DOM. El título es texto plano y el cuerpo ya viene escapado (A5).
    const doc = printWindow.document;
    doc.title = `Reporte de Calidad de Agua - ${sample.location}`;
    const style = doc.createElement("style");
    style.textContent = "@media print { body { margin: 0; padding: 20px; } }";
    doc.head.appendChild(style);
    doc.body.innerHTML = reportHTML;
    hideBrokenImages(doc.body);
    printWindow.print();
  }
}

/** Oculta una imagen que no carga (el logo) sin un manejador `onerror` en el marcado. */
function hideBrokenImages(root: ParentNode): void {
  root.querySelectorAll("img").forEach((img) => {
    img.addEventListener("error", () => {
      img.style.display = "none";
    });
  });
}

/** Alcance del IRCA en el reporte: sobre qué se calculó, qué falta y qué no cubre (DOM-001 B1, RIG-013 §1.4). */
function generateIRCAScopeBlock(scope: NonNullable<IndexResult["scope"]>): string {
  const overrides = scope.overrides.length
    ? `<p style="margin:0 0 6px 0;color:#991b1b;"><strong>IRCA = 100 por el parágrafo del art. 13 (Res. 2115/2007):</strong> ${scope.overrides
        .map((o) => escapeHtml(`${o.motivo} (${o.cita})`))
        .join("; ")}. Valor por fórmula del art. 14: ${escapeHtml(scope.formulaValue)}%.</p>`
    : "";
  const observed =
    scope.observed.length && scope.status !== "ordinario"
      ? `<p style="margin:0 0 6px 0;color:#991b1b;"><strong>Valor observado fuera del límite:</strong> ${scope.observed
          .map((o) => escapeHtml(`${o.parameter} ${o.measured} ${o.unit} (límite ${o.limit}; ${o.citation})`))
          .join("; ")}.${scope.status === "sin-irca" ? " No se calcula IRCA con la información disponible; esto no indica que el resto del agua cumpla." : ""}</p>`
      : "";
  const notices = scope.notices.map((n) => `<p style="margin:0 0 6px 0;color:#991b1b;font-weight:600;">${escapeHtml(n)}</p>`).join("");
  const rejected = scope.rejected
    .map((r) => `<p style="margin:0 0 6px 0;color:#92400e;"><strong>${escapeHtml(r.parameter)}:</strong> ${escapeHtml(r.motivo)}</p>`)
    .join("");
  const unrecognized = scope.unrecognized.length
    ? `<p style="margin:0 0 6px 0;color:#92400e;">No reconocidos (no entraron al cálculo): ${escapeHtml(scope.unrecognized.join(", "))}.</p>`
    : "";
  return `
    <div style="margin:12px 0;padding:10px;border:1px solid #e5e7eb;background:#f9fafb;border-radius:6px;font-size:11px;color:#374151;">
      <p style="margin:0 0 6px 0;"><strong>${escapeHtml(coverageHeadline("IRCA", { value: 0, category: "", details: [], calculationDate: new Date(), scope }))}</strong></p>
      ${overrides}
      ${observed}
      ${notices}
      ${rejected}
      ${unrecognized}
      <p style="margin:0 0 6px 0;">${escapeHtml(IRCA_FRASE_BASE)}</p>
      <p style="margin:0 0 6px 0;">${escapeHtml(scope.reminder)}</p>
      <p style="margin:0;color:#6b7280;">${escapeHtml(IRCA_NOTA_VIGENCIA)}</p>
    </div>`;
}
