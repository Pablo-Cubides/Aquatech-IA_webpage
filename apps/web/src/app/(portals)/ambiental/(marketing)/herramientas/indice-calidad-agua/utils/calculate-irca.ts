// Utilidades para calcular el índice IRCA (Índice de Riesgo de la Calidad del Agua)
// Resolución 2115 de 2007 (arts. 13-15). Constantes: @/lib/normativa (fuente canónica).

import { logger } from "@/lib/logger";
import type {
  WaterSample,
  WaterParameter,
  IndexResult,
  IndexDetail,
  IRCAParameter,
  IRCAScope,
  IRCAStatus,
  IRCAObservedViolation,
  Disinfectant,
} from "../types";
import { IRCA_PARAMETERS, getIRCARiskCategory } from "../data/irca-parameters";
import { IRCA_SCOPE_REMINDER, IRCA_NOTA_BASICOS } from "../data/irca-scope";
import {
  SUSTANCIAS_ART5,
  PLAGUICIDAS_SUMA_MAX_MG_L,
} from "@/lib/normativa";

/**
 * Normaliza nombres de parámetros para mejor coincidencia
 */
export function normalizeParameterName(name: string): string {
  return name
    .toLowerCase()
    .normalize("NFD")
    .replace(/[̀-ͯ]/g, "") // Remover acentos
    .replace(/[^a-z0-9]/g, ""); // Solo letras y números
}

type Compliance = "cumple" | "no-cumple" | "indeterminado";

function numberComplies(value: number, p: IRCAParameter): boolean {
  if (p.minValue !== undefined && value < p.minValue) return false;
  if (p.maxValue !== undefined && value > p.maxValue) return false;
  return true;
}

/**
 * Evalúa cumplimiento. Un resultado censurado ("<L", ">L") no es un número: solo se
 * decide cuando TODO el intervalo posible cae a un lado del valor normativo; si no,
 * es "indeterminado" y la característica se excluye del cálculo (y se informa).
 */
export function evaluateCompliance(param: WaterParameter, p: IRCAParameter): Compliance {
  if (!param.censored) {
    return numberComplies(param.value, p) ? "cumple" : "no-cumple";
  }
  const L = param.value;
  const { minValue: min, maxValue: max } = p;

  if (param.censored === "<") {
    // Microbiología (Cuadro 5, art. 11): "< 1 microorganismo en 100 cm³" es el valor
    // aceptable para la técnica de enzima-sustrato; equivale a ausencia.
    if (max === 0) return L <= 1 ? "cumple" : "indeterminado";
    // Valores posibles: [0, L)
    const todosCumplen = (max === undefined || L <= max) && (min === undefined || min <= 0);
    if (todosCumplen) return "cumple";
    const ninguno = min !== undefined && L <= min;
    return ninguno ? "no-cumple" : "indeterminado";
  }
  // ">" : valores posibles (L, ∞)
  if (max !== undefined && L >= max) return "no-cumple";
  if (max === undefined && (min === undefined || L >= min)) return "cumple";
  return "indeterminado";
}

/** Índice de alias → característica del Cuadro 6. */
function buildAliasIndex(): Map<string, IRCAParameter> {
  const idx = new Map<string, IRCAParameter>();
  for (const p of IRCA_PARAMETERS) {
    for (const alias of [p.name, ...(p.synonyms ?? [])]) {
      idx.set(normalizeParameterName(alias), p);
    }
  }
  return idx;
}
const ALIAS_INDEX = buildAliasIndex();

function matchIrcaParameter(name: string): IRCAParameter | undefined {
  const n = normalizeParameterName(name);
  const exact = ALIAS_INDEX.get(n);
  if (exact) return exact;
  // Respaldo: el encabezado contiene el nombre canónico (p. ej. "Hierro total disuelto").
  return IRCA_PARAMETERS.find((p) => {
    const c = normalizeParameterName(p.name);
    if ((c.includes("nitrato") && n.includes("nitrito")) || (c.includes("nitrito") && n.includes("nitrato"))) {
      return false;
    }
    return n.includes(c);
  });
}

const ART5_INDEX = (() => {
  const m = new Map<string, (typeof SUSTANCIAS_ART5)[number]>();
  for (const s of SUSTANCIAS_ART5) {
    for (const a of [s.nombre, ...s.sinonimos]) m.set(normalizeParameterName(a), s);
  }
  return m;
})();

const PLAGUICIDAS_ALIASES = new Set(
  ["Plaguicidas", "Plaguicidas totales", "Suma de plaguicidas", "Plaguicidas (suma total)"].map(normalizeParameterName),
);
const GIARDIA_ALIASES = new Set(["Giardia", "Giardia spp", "Quistes de Giardia"].map(normalizeParameterName));
const CRYPTO_ALIASES = new Set(
  ["Cryptosporidium", "Criptosporidium", "Cryptosporidium spp", "Ooquistes de Cryptosporidium"].map(normalizeParameterName),
);

interface Override {
  motivo: string;
  cita: string;
}

/**
 * Art. 13, parágrafo: IRCA = 100 si un RESULTADO de los arts. 5 u 8 excede el máximo
 * aceptable, o si hay PRESENCIA de Giardia o Cryptosporidium. Se activa solo ante un
 * resultado ingresado; nunca porque una sustancia "deba medirse".
 */
function detectOverrides(
  params: WaterParameter[],
  indeterminate: string[],
): { overrides: Override[]; recognized: Set<WaterParameter> } {
  const overrides: Override[] = [];
  const recognized = new Set<WaterParameter>();

  for (const p of params) {
    const n = normalizeParameterName(p.name);

    const art5 = ART5_INDEX.get(n);
    if (art5) {
      recognized.add(p);
      const asParam = { name: art5.nombre, unit: art5.unidad, riskScore: 0, maxValue: art5.max, referenceNorm: "" } as IRCAParameter;
      const c = evaluateCompliance(p, asParam);
      if (c === "no-cumple") {
        overrides.push({
          motivo: `${art5.nombre} (${p.censored ?? ""}${p.value} mg/L) supera el máximo aceptable de ${art5.max} mg/L`,
          cita: "Res. 2115/2007, art. 5 (Cuadro 2) y art. 13, parágrafo",
        });
      } else if (c === "indeterminado") {
        indeterminate.push(`${art5.nombre} (${p.censored}${p.value})`);
      }
      continue;
    }

    if (PLAGUICIDAS_ALIASES.has(n)) {
      recognized.add(p);
      const asParam = { name: "Plaguicidas", unit: "mg/L", riskScore: 0, maxValue: PLAGUICIDAS_SUMA_MAX_MG_L, referenceNorm: "" } as IRCAParameter;
      const c = evaluateCompliance(p, asParam);
      if (c === "no-cumple") {
        overrides.push({
          motivo: `La suma de plaguicidas (${p.censored ?? ""}${p.value} mg/L) supera el máximo aceptable de ${PLAGUICIDAS_SUMA_MAX_MG_L} mg/L`,
          cita: "Res. 2115/2007, art. 8, parágrafo 2 y art. 13, parágrafo",
        });
      } else if (c === "indeterminado") {
        indeterminate.push(`Plaguicidas (${p.censored}${p.value})`);
      }
      continue;
    }

    const isGiardia = GIARDIA_ALIASES.has(n);
    const isCrypto = CRYPTO_ALIASES.has(n);
    if (isGiardia || isCrypto) {
      recognized.add(p);
      const nombre = isGiardia ? "Giardia" : "Cryptosporidium";
      // Valor aceptable = 0 (art. 11, parágrafo 3). "<1" = no se detectó.
      const presencia = p.censored === "<" ? false : p.censored === ">" ? true : p.value > 0;
      if (presencia) {
        overrides.push({
          motivo: `Presencia de ${nombre}`,
          cita: "Res. 2115/2007, art. 11 (parágrafo 3) y art. 13, parágrafo",
        });
      }
    }
  }
  return { overrides, recognized };
}

/**
 * Los seis análisis básicos del art. 1 de la Res. 2115/2007: turbiedad, color aparente, pH, cloro residual libre
 * (o residual del desinfectante), coliformes totales y Escherichia coli. Exigirlos todos para el IRCA por muestra es una
 * regla de la herramienta apoyada en el art. 1, el parágrafo del art. 14 y los Cuadros 11 y 12 (RIG-013, R1).
 */
export const IRCA_BASIC_IDS = ["turbiedad", "color", "ph", "cloro", "coliformes", "ecoli"] as const;

/** Desinfectantes que NO son cloro libre, detectados por el nombre del parámetro (nombres normalizados). */
const CLORO_TOTAL_HINTS = ["clorototal", "clorocombinado", "clororesidualtotal", "clorototalresidual"];
const OTHER_DISINFECTANT_HINTS: Array<[string, string]> = [
  ["cloramina", "cloraminas"],
  ["dioxidodecloro", "dióxido de cloro"],
  ["ozono", "ozono"],
  ["residualdedesinfectante", "residual de otro desinfectante"],
  ["residualdesinfectante", "residual de otro desinfectante"],
];
const DISINFECTANT_LABEL: Record<Exclude<Disinfectant, "cloro-libre" | "cloro-total">, string> = {
  cloraminas: "cloraminas",
  "dioxido-de-cloro": "dióxido de cloro",
  ozono: "ozono",
  "uv-sin-residual": "UV o desinfección sin residual",
  otro: "otro desinfectante",
};

function limitText(p: IRCAParameter): string {
  if (p.minValue !== undefined && p.maxValue !== undefined) return `${p.minValue}–${p.maxValue} ${p.unit}`;
  if (p.maxValue !== undefined) return p.maxValue === 0 ? "0 / ausencia" : `máx. ${p.maxValue} ${p.unit}`;
  if (p.minValue !== undefined) return `mín. ${p.minValue} ${p.unit}`;
  return "—";
}

/**
 * Nivel de riesgo en palabras. SIN RIESGO nunca se presenta como «agua apta» a secas (RIG-013 §1.4): se dice qué
 * nivel es según el Cuadro 7 y para qué características; la frase del Cuadro 7 va entre comillas y atribuida.
 */
function describeLevel(category: { category: string; description: string }, status: IRCAStatus): string {
  if (category.category === "Sin riesgo") {
    return status === "ordinario"
      ? "Nivel SIN RIESGO según el Cuadro 7 (art. 15), para las características ingresadas. El Cuadro 7 lo describe, en su columna de acciones mensuales, como «agua apta para consumo humano»; esto no sustituye la vigilancia de su autoridad sanitaria."
      : "Nivel SIN RIESGO según el Cuadro 7 (art. 15), para las características ingresadas.";
  }
  return `Según el Cuadro 7 (art. 15): ${category.description}.`;
}

/**
 * Calcula el IRCA por muestra (art. 14) con las reglas de RIG-013:
 * - IRCA ordinario solo con los seis análisis básicos de la muestra; si falta alguno, o alguno es indeterminado,
 *   no hay IRCA ni nivel de riesgo («sin IRCA ordinario»), sino lo observado fuera del límite y lo que falta.
 * - Única excepción: IRCA = 100 por el parágrafo del art. 13 (un resultado de los arts. 5/8 o presencia de
 *   Giardia/Cryptosporidium), con aviso de cobertura.
 * - Cloro total no se acepta como cloro residual libre; otro desinfectante es «caso no cubierto».
 * `value` es `null` cuando no hay IRCA que mostrar. Devuelve `null` solo si la muestra no trae nada del Cuadro 6.
 */
export function calculateIRCA(sample: WaterSample): IndexResult | null {
  // Verificar que sea Colombia
  if (sample.country !== "Colombia") {
    return null;
  }

  const details: IndexDetail[] = [];
  let totalRiskScore = 0; // Suma de puntajes de parámetros analizados
  let nonCompliantRiskScore = 0; // Suma de puntajes de parámetros que NO cumplen
  const missingParameters: string[] = [];
  const indeterminate: string[] = [];
  const observed: IRCAObservedViolation[] = [];
  const rejected: Array<{ parameter: string; motivo: string }> = [];
  const notices: string[] = [];
  const used = new Set<WaterParameter>();
  const resolved = new Set<string>(); // id de las características con resultado decidible

  // Primero, los resultados que activan el parágrafo del art. 13
  const { overrides, recognized } = detectOverrides(sample.parameters, indeterminate);
  recognized.forEach((p) => used.add(p));

  // Desinfectante: el cloro total no es cloro residual libre; otro desinfectante no tiene puntaje en el Cuadro 6.
  const declared = sample.disinfectant ?? "cloro-libre";
  let otherDisinfectant: string | undefined =
    declared !== "cloro-libre" && declared !== "cloro-total" ? DISINFECTANT_LABEL[declared] : undefined;
  for (const p of sample.parameters) {
    if (used.has(p)) continue;
    const n = normalizeParameterName(p.name);
    if (CLORO_TOTAL_HINTS.some((h) => n.includes(h))) {
      rejected.push({
        parameter: p.name,
        motivo:
          "El cloro total no es cloro residual libre: se rechazó la fila. El Cuadro 6 puntúa el cloro residual libre (art. 9, num. 2); un valor de cloro total no puede ocupar su lugar.",
      });
      used.add(p);
      continue;
    }
    const other = OTHER_DISINFECTANT_HINTS.find(([h]) => n.includes(h));
    if (other) {
      otherDisinfectant ??= other[1];
      used.add(p);
    }
  }

  // Asignar cada parámetro de la muestra a lo sumo a una característica del Cuadro 6
  const assigned = new Map<string, WaterParameter>();
  for (const p of sample.parameters) {
    if (used.has(p)) continue;
    const ircaParam = matchIrcaParameter(p.name);
    if (!ircaParam) continue;
    const key = ircaParam.id ?? ircaParam.name;
    if (key === "cloro" && declared === "cloro-total") {
      rejected.push({
        parameter: p.name,
        motivo: "Declaró cloro total como desinfectante: ese valor no es cloro residual libre y se rechazó (art. 9, num. 2; Cuadro 6).",
      });
      used.add(p);
      continue;
    }
    if (!assigned.has(key)) {
      assigned.set(key, p);
      used.add(p);
    }
  }

  // Otro desinfectante solo es «caso no cubierto» si no hay cloro residual libre medido que lo sustituya.
  const uncovered =
    otherDisinfectant !== undefined && !assigned.has("cloro")
      ? `Caso no cubierto por esta calculadora: el desinfectante usado (${otherDisinfectant}) no es cloro residual libre. El art. 9, num. 2 remite a los valores de la OMS adoptados por el Ministerio y el Cuadro 6 solo asigna puntaje al cloro residual libre; sin valor aceptable ni puntaje no se puede automatizar. Sus datos se conservan.`
      : undefined;

  for (const ircaParam of IRCA_PARAMETERS) {
    const measuredParam = assigned.get(ircaParam.id ?? ircaParam.name);

    if (!measuredParam) {
      missingParameters.push(ircaParam.name);
      continue;
    }

    const compliance = evaluateCompliance(measuredParam, ircaParam);
    const shown = `${measuredParam.censored ?? ""}${measuredParam.value}`;

    if (compliance === "indeterminado") {
      // No se puede decidir: fuera del numerador y del denominador, y se informa.
      indeterminate.push(`${ircaParam.name} (${shown} ${ircaParam.unit})`);
      missingParameters.push(ircaParam.name);
      continue;
    }

    resolved.add(ircaParam.id ?? ircaParam.name);
    totalRiskScore += ircaParam.riskScore;
    const complies = compliance === "cumple";
    if (!complies) {
      nonCompliantRiskScore += ircaParam.riskScore;
      observed.push({
        parameter: ircaParam.name,
        measured: shown,
        unit: ircaParam.unit,
        limit: limitText(ircaParam),
        citation: ircaParam.referenceNorm,
      });
      if (ircaParam.id === "ecoli") {
        notices.push(
          "Se detectó Escherichia coli. El art. 11, parágrafo 2 de la Res. 2115/2007 dispone que ninguna muestra debe contener E. coli: el nivel de riesgo que sigue no reemplaza este aviso.",
        );
      }
    }

    const standardDisplay =
      ircaParam.minValue !== undefined && ircaParam.maxValue !== undefined
        ? `${ircaParam.minValue} - ${ircaParam.maxValue}`
        : ircaParam.maxValue !== undefined
          ? `≤ ${ircaParam.maxValue}`
          : ircaParam.minValue !== undefined
            ? `≥ ${ircaParam.minValue}`
            : "—";

    details.push({
      parameter: ircaParam.name,
      measuredValue: measuredParam.value,
      unit: ircaParam.unit,
      standard: ircaParam.maxValue ?? ircaParam.minValue,
      standardDisplay,
      complies,
      contribution: ircaParam.riskScore,
      value: complies ? "Cumple" : "No cumple",
      description: complies
        ? `${shown} ${ircaParam.unit} cumple con la norma`
        : `${shown} ${ircaParam.unit} NO cumple con la norma`,
    });
  }

  const unrecognized = sample.parameters.filter((p) => !used.has(p)).map((p) => p.name);
  // Un duplicado de una característica ya asignada tampoco se usa: se informa igual.

  // Nada del Cuadro 6 ni del parágrafo del art. 13 en la muestra: no hay IRCA que ofrecer (ni siquiera «sin IRCA»).
  const touchesIrca = assigned.size > 0 || overrides.length > 0 || rejected.length > 0 || uncovered !== undefined;
  if (!touchesIrca) {
    return null;
  }

  const basicMissing = IRCA_BASIC_IDS.filter((id) => !resolved.has(id)).map(
    (id) => IRCA_PARAMETERS.find((p) => p.id === id)?.name ?? id,
  );
  const basicComplete = basicMissing.length === 0;

  // Qué clase de resultado es.
  let status: IRCAStatus;
  if (overrides.length > 0) status = "paragrafo-art13";
  else if (uncovered) status = "caso-no-cubierto";
  else if (!basicComplete) status = "sin-irca";
  else status = "ordinario";

  if (status === "paragrafo-art13" && !basicComplete) {
    notices.push(
      `Cobertura: el análisis básico está incompleto (faltan: ${basicMissing.join(", ")}). El IRCA = 100 se debe solo al resultado del parágrafo del art. 13; no dice nada sobre las características que no se ingresaron.`,
    );
  }

  const formulaValue = totalRiskScore === 0 ? 0 : (nonCompliantRiskScore / totalRiskScore) * 100;
  const hasValue = status === "ordinario" || status === "paragrafo-art13";
  const ircaValue = status === "paragrafo-art13" ? 100 : formulaValue;

  let category: ReturnType<typeof getIRCARiskCategory> = null;
  if (hasValue) {
    category = getIRCARiskCategory(ircaValue);
    if (!category) {
      logger.warn("IRCA no numérico: no se publica resultado", { ircaValue, sampleId: sample.id });
      return null;
    }
  }

  const scope: IRCAScope = {
    status,
    basicTotal: IRCA_BASIC_IDS.length,
    basicPresent: IRCA_BASIC_IDS.length - basicMissing.length,
    basicMissing,
    observed,
    rejected,
    notices,
    ...(uncovered ? { uncovered } : {}),
    calculatedOn: details.length,
    totalCharacteristics: IRCA_PARAMETERS.length,
    analyzedScore: totalRiskScore,
    notAnalyzed: missingParameters,
    unrecognized,
    indeterminate,
    overrides,
    formulaValue: Math.round(formulaValue * 100) / 100,
    reminder: IRCA_SCOPE_REMINDER,
  };

  const sortedDetails = details.sort((a, b) => {
    // Ordenar: primero los que no cumplen
    if (!a.complies && b.complies) return -1;
    if (a.complies && !b.complies) return 1;
    return 0;
  });
  const missingOut = missingParameters.length > 0 ? missingParameters : undefined;

  if (!category) {
    return {
      value: null,
      category: status === "caso-no-cubierto" ? "Caso no cubierto" : "Sin IRCA ordinario",
      details: sortedDetails,
      missingParameters: missingOut,
      calculationDate: new Date(),
      scope,
    };
  }

  return {
    value: Math.round(ircaValue * 100) / 100, // 2 decimales
    category: category.category,
    riskLevel: describeLevel(category, status),
    details: sortedDetails,
    missingParameters: missingOut,
    calculationDate: new Date(),
    scope,
  };
}

/** Texto de una línea sobre qué características sustentan el resultado (cobertura: va ANTES del nivel de riesgo). */
export function describeIRCAScope(scope: IRCAScope): string {
  if (scope.status === "caso-no-cubierto") {
    return scope.uncovered ?? "Caso no cubierto por esta calculadora.";
  }
  if (scope.status === "sin-irca") {
    return `Sin IRCA ordinario. Faltan: ${scope.basicMissing.join(", ")}. ${IRCA_NOTA_BASICOS} Los datos ingresados se conservan.`;
  }
  const base = `Calculado sobre ${scope.calculatedOn} de las ${scope.totalCharacteristics} características del Cuadro 6 (suma de puntajes analizados: ${scope.analyzedScore} de 100)`;
  if (scope.status === "paragrafo-art13") return `${base}.`;
  return `${base}: análisis básico completo (art. 1).`;
}

export interface MonthlyIRCA {
  /** yyyy-mm */
  month: string;
  /** Art. 14: Σ IRCA de las muestras con IRCA / número de esas muestras. `null` si ninguna tiene IRCA. */
  value: number | null;
  /** Nivel del Cuadro 7; `null` si el mes es parcial (M ≠ N) o no hay valor: un parcial no se clasifica como mensual completo. */
  category: string | null;
  riskLevel?: string;
  /** N: muestras con IRCA calculado que entraron al promedio. */
  sampleCount: number;
  /** M: muestras realizadas en el mes. */
  totalSamples: number;
  /** `true` si N < M: «parcial X % sobre N de M». */
  partial: boolean;
  /** Muestras del mes que no entran (sin IRCA ordinario o caso no cubierto), con el motivo. */
  excluded: Array<{ id: string; location: string; motivo: string }>;
  /** @deprecated usar `excluded.length`. */
  excludedSamples: number;
  perSample: Array<{ id: string; location: string; date: string; irca: number }>;
}

/** Redondeo a 2 decimales robusto al error de coma flotante (9,675 → 9,68). */
function round2(x: number): number {
  return Math.round((x + Number.EPSILON) * 100) / 100;
}

/**
 * IRCA mensual (art. 14): promedio simple de los IRCA de las muestras del mes. La norma no dice qué hacer con una
 * muestra sin IRCA: no se cuenta como 0 (premiaría no medir) ni se excluye en silencio. Si hay muestras excluidas el
 * mes se rotula «parcial X % sobre N de M» y no se clasifica con el Cuadro 7 (RIG-013, R6).
 * El llamador debe pasar las muestras de UN sistema de suministro. Agrupa por mes de `sampleDate` (yyyy-mm-dd) o `date`.
 */
export function calculateMonthlyIRCA(samples: WaterSample[]): MonthlyIRCA[] {
  const byMonth = new Map<string, WaterSample[]>();
  for (const s of samples) {
    const d = s.sampleDate ?? (s.date ? s.date.toISOString().slice(0, 10) : "");
    const m = /^(\d{4})-(\d{2})/.exec(d);
    if (!m) continue;
    const key = `${m[1]}-${m[2]}`;
    byMonth.set(key, [...(byMonth.get(key) ?? []), s]);
  }

  const out: MonthlyIRCA[] = [];
  for (const [month, list] of [...byMonth.entries()].sort(([a], [b]) => a.localeCompare(b))) {
    const perSample: MonthlyIRCA["perSample"] = [];
    const excluded: MonthlyIRCA["excluded"] = [];
    for (const s of list) {
      const r = calculateIRCA(s);
      if (!r || r.value === null) {
        excluded.push({
          id: s.id,
          location: s.location,
          motivo: !r
            ? "sin características del Cuadro 6"
            : r.scope?.status === "caso-no-cubierto"
              ? "caso no cubierto (desinfectante distinto del cloro libre)"
              : `sin IRCA ordinario (faltan: ${r.scope?.basicMissing.join(", ") ?? "análisis básico"})`,
        });
        continue;
      }
      perSample.push({ id: s.id, location: s.location, date: s.sampleDate ?? "", irca: r.value });
    }
    const partial = excluded.length > 0;
    const base = {
      month,
      sampleCount: perSample.length,
      totalSamples: list.length,
      partial,
      excluded,
      excludedSamples: excluded.length,
      perSample,
    };
    if (perSample.length === 0) {
      out.push({ ...base, value: null, category: null });
      continue;
    }
    const value = round2(perSample.reduce((acc, x) => acc + x.irca, 0) / perSample.length);
    if (partial) {
      out.push({ ...base, value, category: null });
      continue;
    }
    const cat = getIRCARiskCategory(value);
    if (!cat) continue; // media no numérica: no hay categoría que mostrar
    out.push({ ...base, value, category: cat.category, riskLevel: describeLevel(cat, "ordinario") });
  }
  return out;
}

/**
 * Genera un resumen textual del resultado IRCA
 */
export function getIRCASummary(result: IndexResult): string {
  const nonCompliant = result.details.filter((d) => !d.complies);
  const scope = result.scope;

  if (scope?.status === "paragrafo-art13") {
    return `IRCA = 100 por el parágrafo del art. 13 de la Res. 2115/2007: ${scope.overrides.map((o) => o.motivo).join("; ")}.`;
  }

  if (scope?.status === "caso-no-cubierto") {
    return scope.uncovered ?? "Caso no cubierto por esta calculadora.";
  }

  if (scope?.status === "sin-irca") {
    const seen = scope.observed.length
      ? ` Valor(es) observado(s) fuera del límite: ${scope.observed.map((o) => `${o.parameter} ${o.measured} ${o.unit} (${o.limit})`).join("; ")}. Esto no indica que el resto del agua cumpla.`
      : "";
    return `Sin IRCA ordinario: faltan ${scope.basicMissing.join(", ")}.${seen}`;
  }

  if (nonCompliant.length === 0) {
    return `Las ${result.details.length} características analizadas cumplen con los valores máximos aceptables (IRCA sobre ${result.details.length} de 22 características del Cuadro 6).`;
  }

  return `${nonCompliant.length} de ${result.details.length} parámetros no cumplen: ${nonCompliant.map((d) => d.parameter).join(", ")}.`;
}

/**
 * Exporta los datos del cálculo para propósitos educativos
 */
export function explainIRCACalculation(
  sample: WaterSample,
  result: IndexResult
): string {
  const lines: string[] = [];

  lines.push("=== CÁLCULO DEL ÍNDICE IRCA ===\n");
  lines.push(
    "IRCA (Índice de Riesgo de la Calidad del Agua para Consumo Humano)"
  );
  lines.push("Resolución 2115 de 2007 - Colombia (arts. 13-15)\n");

  lines.push(`Muestra: ${sample.location}`);
  const dateStr = sample.sampleDate || (sample.date ? sample.date.toLocaleDateString() : "N/A");
  lines.push(`Fecha: ${dateStr}\n`);

  lines.push("Fórmula:");
  lines.push(
    "%IRCA = (Σ puntajes NO conformes / Σ puntajes analizados) × 100\n"
  );

  lines.push("Parámetros analizados:");
  let totalScore = 0;
  let nonCompliantScore = 0;

  for (const detail of result.details) {
    totalScore += detail.contribution || 0;
    if (!detail.complies) {
      nonCompliantScore += detail.contribution || 0;
    }

    const status = detail.complies ? "✓ CUMPLE" : "✗ NO CUMPLE";
    lines.push(
      `  ${detail.parameter}: ${detail.measuredValue} ${detail.unit} (Norma: ${detail.standardDisplay || detail.standard} ${detail.unit}) - ${status} [${detail.contribution} puntos]`
    );
  }

  lines.push(`\nTotal puntajes analizados: ${totalScore}`);
  lines.push(`Total puntajes NO conformes: ${nonCompliantScore}`);

  if (result.value === null) {
    lines.push("\nNO SE CALCULA IRCA ORDINARIO: no hay un valor ni un nivel de riesgo que mostrar.");
  } else {
    lines.push(
      `\n%IRCA (fórmula) = (${nonCompliantScore} / ${totalScore}) × 100 = ${totalScore === 0 ? 0 : Math.round((nonCompliantScore / totalScore) * 10000) / 100}%`
    );
  }

  if (result.scope && result.scope.overrides.length > 0) {
    lines.push("\nPARÁGRAFO DEL ART. 13: se asigna IRCA = 100 \"independientemente de los otros resultados\":");
    for (const o of result.scope.overrides) lines.push(`  • ${o.motivo} [${o.cita}]`);
  }
  if (result.value !== null) {
    lines.push(`\nIRCA = ${result.value}%`);
    lines.push(`Categoría: ${result.category}`);
    if (result.riskLevel) lines.push(`Descripción: ${result.riskLevel}`);
  } else {
    lines.push(`\nResultado: ${result.category}`);
  }

  if (result.scope) {
    lines.push(`\n${describeIRCAScope(result.scope)}`);
    if (result.scope.observed.length > 0) {
      lines.push("Valores observados fuera del límite:");
      for (const o of result.scope.observed) lines.push(`  • ${o.parameter}: ${o.measured} ${o.unit} (límite ${o.limit}; ${o.citation})`);
    }
    for (const r of result.scope.rejected) lines.push(`Fila rechazada — ${r.parameter}: ${r.motivo}`);
    for (const n of result.scope.notices) lines.push(n);
    if (result.scope.notAnalyzed.length > 0) {
      lines.push(`Características del Cuadro 6 no analizadas (${result.scope.notAnalyzed.length}): ${result.scope.notAnalyzed.join(", ")}`);
    }
    if (result.scope.indeterminate.length > 0) {
      lines.push(`Resultados censurados que no permiten decidir cumplimiento (excluidos del cálculo): ${result.scope.indeterminate.join(", ")}`);
    }
    if (result.scope.unrecognized.length > 0) {
      lines.push(`Parámetros del archivo que no se reconocieron y NO entraron al cálculo: ${result.scope.unrecognized.join(", ")}`);
    }
    lines.push(`\n${result.scope.reminder}`);
  }

  return lines.join("\n");
}
