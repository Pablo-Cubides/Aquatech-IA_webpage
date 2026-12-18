// Constantes para Drinking Water Quality Index (DWQI) - Método WA-WQI

import { findBand } from "@/lib/scales/find-band";
import { buildScale } from "@/lib/scales/scale-direction";
import type { DWQIParameter } from "../types";

// Qué respalda cada valor de referencia (`standard`) de las 18 variables. Verificado por Rigor técnico
// contra WHO, «Guidelines for drinking-water quality», 4.ª ed. con 1.º y 2.º addenda (2022); detalle por
// variable en coordinacion/RIGOR-003. Solo tres son valores guía de la OMS: atribuirle a la OMS las
// 18 es falso. Lo que no respalda una fuente no debe parecer que la tiene.
export const REF_OMS_VALOR_GUIA =
  "Valor guía de la OMS (Guidelines for drinking-water quality, 2022)";
export const REF_OMS_ACEPTABILIDAD =
  "Umbral de aceptabilidad (sabor, color, incrustaciones) que la OMS menciona sin valor guía; no es una norma";
export const REF_HERRAMIENTA =
  "Valor de referencia de la herramienta; sin norma ni fuente oficial detrás";

// Parámetros DWQI con valores estándar (Si) y valores ideales (Vi)
export const DWQI_PARAMETERS: DWQIParameter[] = [
  {
    name: "pH",
    unit: "unidades",
    standard: 8.5,
    idealValue: 7.0,
    referenceNorm: REF_OMS_ACEPTABILIDAD,
  },
  {
    name: "Turbiedad",
    unit: "NTU",
    standard: 5,
    idealValue: 0,
    referenceNorm: REF_HERRAMIENTA,
  },
  {
    name: "Color",
    unit: "UC",
    standard: 15,
    idealValue: 0,
    referenceNorm: REF_OMS_ACEPTABILIDAD,
  },
  {
    name: "TDS",
    unit: "mg/L",
    standard: 1000,
    idealValue: 0,
    referenceNorm: REF_OMS_ACEPTABILIDAD,
  },
  {
    name: "Dureza total",
    unit: "mg/L CaCO₃",
    standard: 300,
    idealValue: 0,
    referenceNorm: REF_HERRAMIENTA,
  },
  {
    name: "Alcalinidad",
    unit: "mg/L CaCO₃",
    standard: 200,
    idealValue: 0,
    referenceNorm: REF_HERRAMIENTA,
  },
  {
    name: "Cloruros",
    unit: "mg/L",
    standard: 250,
    idealValue: 0,
    referenceNorm: REF_OMS_ACEPTABILIDAD,
  },
  {
    name: "Sulfatos",
    unit: "mg/L",
    standard: 250,
    idealValue: 0,
    referenceNorm: REF_OMS_ACEPTABILIDAD,
  },
  {
    name: "Nitratos",
    unit: "mg/L",
    standard: 50,
    idealValue: 0,
    referenceNorm: REF_OMS_VALOR_GUIA,
  },
  {
    name: "Fosfatos",
    unit: "mg/L",
    standard: 5,
    idealValue: 0,
    referenceNorm: REF_HERRAMIENTA,
  },
  {
    name: "Hierro",
    unit: "mg/L",
    standard: 0.3,
    idealValue: 0,
    referenceNorm: REF_OMS_ACEPTABILIDAD,
  },
  {
    name: "Conductividad",
    unit: "µS/cm",
    standard: 400,
    idealValue: 0,
    referenceNorm: REF_HERRAMIENTA,
  },
  {
    // El 5 mg/L es el valor guía de la OMS para cloro libre. El «ideal» 0,5 NO lo es: es el residual
    // mínimo de cloro libre tras 30 min de contacto a pH < 8 para desinfectar bien (RIGOR-003).
    name: "Cloro residual",
    unit: "mg/L",
    standard: 5,
    idealValue: 0.5,
    referenceNorm: REF_OMS_VALOR_GUIA,
  },
  {
    name: "Calcio",
    unit: "mg/L",
    standard: 75,
    idealValue: 0,
    referenceNorm: REF_HERRAMIENTA,
  },
  {
    name: "Magnesio",
    unit: "mg/L",
    standard: 50,
    idealValue: 0,
    referenceNorm: REF_HERRAMIENTA,
  },
  {
    name: "Sodio",
    unit: "mg/L",
    standard: 200,
    idealValue: 0,
    referenceNorm: REF_OMS_ACEPTABILIDAD,
  },
  {
    name: "Fluoruros",
    unit: "mg/L",
    standard: 1.5,
    idealValue: 0,
    referenceNorm: REF_OMS_VALOR_GUIA,
  },
  {
    name: "Aluminio",
    unit: "mg/L",
    standard: 0.2,
    idealValue: 0,
    referenceNorm: REF_OMS_ACEPTABILIDAD,
  },
];

// Categorías de calidad DWQI
export interface DWQICategory {
  min: number;
  max: number;
  category: string;
  description: string;
  color: string;
}

/**
 * Mínimo de parámetros del método para emitir una categoría del DWQI. CRITERIO DE LA HERRAMIENTA, no de la fuente: Tyagi et al. (2013)
 * no fija un mínimo (RIGOR-003). Igual que el WQI, se toma el piso documentado más bajo (CCME 2001: cuatro). Por debajo no se muestra
 * valor ni categoría (RIG-013, R7). Rigor debe confirmarlo.
 */
export const DWQI_MIN_PARAMETROS = 4;

export const DWQI_CATEGORIES: DWQICategory[] = [
  {
    min: 0,
    max: 25,
    category: "Excelente",
    description: "Categoría «Excelente» del método DWQI: baja desviación respecto a los valores de referencia de los parámetros ingresados (convención del índice, no una conclusión sobre la salud)",
    color: "#22c55e", // green-500
  },
  {
    min: 26,
    max: 50,
    category: "Buena",
    description: "Categoría «Buena» del método DWQI: desviación reducida respecto a los valores de referencia de los parámetros ingresados (convención del índice, no una conclusión sobre la salud)",
    color: "#84cc16", // lime-500
  },
  {
    min: 51,
    max: 75,
    category: "Pobre",
    description: "Agua pobre, requiere tratamiento",
    color: "#eab308", // yellow-500
  },
  {
    min: 76,
    max: 100,
    category: "Muy pobre",
    description: "Agua muy pobre, no recomendada",
    color: "#f97316", // orange-500
  },
  {
    min: 101,
    max: 999,
    category: "No apta",
    description: "Agua no apta para consumo humano",
    color: "#ef4444", // red-500
  },
];

/** Sentido de lectura: en el DWQI un valor alto es PEOR calidad (desviación respecto a la referencia), al revés que el WQI. */
export const DWQI_SCALE = buildScale(DWQI_CATEGORIES, "lower-is-better", { openTop: true });

/**
 * Categoría de un DWQI. `null` si el valor no es un número no negativo: nunca una categoría
 * inventada (antes, lo que no encajaba en ningún rango entero se etiquetaba «No apta»).
 * Por encima de 101 sigue siendo «No apta» (la escala no tiene techo).
 *
 * DECISIONES NUESTRAS, SIN RESPALDO DE LA FUENTE (ver cabecera de lib/scales/find-band.ts):
 *  - Un valor entre dos rangos enteros (25.5) cae en el superior, la categoría peor. Tyagi et al. (2013)
 *    da rangos enteros (0-25, 26-50…) y no dice cómo tratar un decimal entre ellos.
 *  - Un DWQI de exactamente 25 se clasifica como «Excelente» (y 50 «Buena», 75 «Pobre», 100 «Muy pobre»):
 *    el corte pertenece a la categoría inferior. Coincide con los rangos enteros de Tyagi, pero la fuente
 *    no define a quién pertenece el valor del corte.
 */
export function getDWQICategory(dwqiValue: number): DWQICategory | null {
  return findBand(dwqiValue, DWQI_CATEGORIES, { gap: "upper", openTop: DWQI_SCALE.openTop });
}
