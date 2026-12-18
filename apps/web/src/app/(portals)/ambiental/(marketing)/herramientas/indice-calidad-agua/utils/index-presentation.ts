// Presentación común de un índice en pantalla y PDF (RIG-013 §1.4): la cobertura va ANTES del nivel de riesgo, y un
// resultado incompleto o parcial nunca lleva color verde, check ni titular tranquilizador.
import type { IndexResult, IndexType } from "../types";
import { describeIRCAScope } from "./calculate-irca";

/** Gris neutro: valor sin categoría o resultado incompleto (nunca el color de una categoría). */
export const NEUTRAL_COLOR = "#6b7280";

/** Frase de cobertura exigida para WQI y DWQI (RIG-013, R7). */
export function coverageLine(result: IndexResult): string | null {
  if (!result.coverage) return null;
  const { used, total, minimum } = result.coverage;
  if (result.value === null) {
    return `Cobertura insuficiente: solo ${used} de los ${total} parámetros del método (mínimo de esta herramienta: ${minimum}). No se emite valor ni categoría.`;
  }
  return `Índice calculado sobre ${used} de ${total} parámetros del método; sin los parámetros críticos no se puede decir que el agua sea apta, ni segura, ni de buena calidad.`;
}

/** Línea de cobertura de cualquier índice, la primera que se lee. */
export function coverageHeadline(type: IndexType, result: IndexResult): string {
  if (type === "IRCA" && result.scope) return describeIRCAScope(result.scope);
  return coverageLine(result) ?? "";
}

/** ¿El resultado es completo? Solo entonces puede usar el color de su categoría. */
export function isCompleteResult(type: IndexType, result: IndexResult): boolean {
  if (result.value === null) return false;
  if (type === "IRCA") return result.scope?.status === "ordinario" || result.scope?.status === "paragrafo-art13";
  return !!result.coverage && result.coverage.used >= result.coverage.total;
}

/** Color a usar: el de la categoría solo si el resultado es completo o es un incumplimiento (IRCA 100 / niveles de riesgo). */
export function resultColor(type: IndexType, result: IndexResult, categoryColor: string | undefined): string {
  if (result.value === null) return NEUTRAL_COLOR;
  if (type === "IRCA") {
    // Un IRCA calculado con análisis básico completo, o el 100 del parágrafo, conserva su color de riesgo.
    return result.scope?.status === "ordinario" || result.scope?.status === "paragrafo-art13"
      ? (categoryColor ?? NEUTRAL_COLOR)
      : NEUTRAL_COLOR;
  }
  return isCompleteResult(type, result) ? (categoryColor ?? NEUTRAL_COLOR) : NEUTRAL_COLOR;
}

/** Texto que ocupa el lugar del número. «Sin IRCA ordinario», nunca un hueco ni un cero. */
export function headlineValue(result: IndexResult): string {
  if (result.value !== null) return `${result.value.toFixed(2)}${result.scope ? " %" : ""}`;
  return result.category;
}

/** Línea corta de cobertura para el encabezado de cada hoja del PDF (RIG-013 §1.4). */
export function coverageShort(type: IndexType, result: IndexResult): string {
  if (type === "IRCA" && result.scope) {
    const sc = result.scope;
    if (sc.status === "caso-no-cubierto") return "IRCA: caso no cubierto (desinfectante distinto del cloro libre)";
    if (sc.status === "sin-irca") return `IRCA: sin IRCA ordinario; análisis básico ${sc.basicPresent} de ${sc.basicTotal}`;
    if (sc.status === "paragrafo-art13") return `IRCA = 100 por el parágrafo del art. 13; análisis básico ${sc.basicPresent} de ${sc.basicTotal}`;
    return `IRCA sobre ${sc.calculatedOn} de ${sc.totalCharacteristics} características del Cuadro 6; análisis básico ${sc.basicPresent} de ${sc.basicTotal}`;
  }
  if (result.coverage) {
    const { used, total } = result.coverage;
    return result.value === null
      ? `${type}: cobertura insuficiente (${used} de ${total} parámetros)`
      : `${type} calculado sobre ${used} de ${total} parámetros del método`;
  }
  return "";
}
