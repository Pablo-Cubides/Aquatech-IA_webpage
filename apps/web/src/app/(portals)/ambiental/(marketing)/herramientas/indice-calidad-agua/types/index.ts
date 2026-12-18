// Tipos para la aplicación de índices de calidad del agua

export type Country = "Colombia" | "Internacional" | "Otro";

export type DataSource = "manual" | "csv" | "api";

export type IndexType = "IRCA" | "WQI" | "DWQI";

export interface WaterParameter {
  name: string;
  value: number;
  unit: string;
  timestamp?: Date;
  /**
   * Resultado censurado ("<0,1" o ">10"): `value` guarda el límite y este campo el operador.
   * Un resultado censurado NO es un número: la calculadora solo lo usa si el intervalo
   * (0, límite) o (límite, ∞) queda enteramente a un lado del valor normativo.
   */
  censored?: "<" | ">";
}

/** Desinfectante que declara quien carga la muestra (RIG-013, R2). Solo el cloro libre tiene valor aceptable y puntaje en el Cuadro 6. */
export type Disinfectant =
  | "cloro-libre"
  | "cloro-total"
  | "cloraminas"
  | "dioxido-de-cloro"
  | "ozono"
  | "uv-sin-residual"
  | "otro";

export interface WaterSample {
  id: string;
  /** Desinfectante usado; si no se declara se asume cloro libre y se vigila por el nombre del parámetro. */
  disinfectant?: Disinfectant;
  date?: Date; // Usado internamente
  sampleDate?: string; // Formato string para CSV/inputs
  location: string;
  country: Country;
  source?: string; // Usado internamente
  dataSource?: DataSource; // Para inputs
  parameters: WaterParameter[];
  indices?: {
    IRCA?: IndexResult;
    WQI?: IndexResult;
    DWQI?: IndexResult;
  };
}

/**
 * Qué clase de resultado entrega el IRCA de una muestra (RIG-013, §1.4):
 * - `ordinario`: los seis análisis básicos (art. 1) están y se aplicó la fórmula del art. 14;
 * - `paragrafo-art13`: IRCA = 100 por el parágrafo del art. 13, aunque el análisis básico esté incompleto;
 * - `sin-irca`: faltan básicos (o alguno es indeterminado): no hay IRCA ordinario ni nivel de riesgo;
 * - `caso-no-cubierto`: el desinfectante no es cloro libre y el Cuadro 6 no le da puntaje.
 */
export type IRCAStatus = "ordinario" | "paragrafo-art13" | "sin-irca" | "caso-no-cubierto";

/** Valor observado fuera del límite; se muestra aunque no haya IRCA. */
export interface IRCAObservedViolation {
  parameter: string;
  measured: string;
  unit: string;
  limit: string;
  citation: string;
}

export interface IRCAScope {
  /** Clase de resultado (ver `IRCAStatus`). */
  status: IRCAStatus;
  /** Los seis análisis básicos del art. 1 que exige la herramienta (criterio de la herramienta apoyado en art. 1, art. 14 par. y Cuadros 11 y 12). */
  basicTotal: number;
  /** Básicos con resultado decidible en la muestra. */
  basicPresent: number;
  /** Nombres de los básicos que faltan o son indeterminados. */
  basicMissing: string[];
  /** Valores observados fuera del límite entre lo ingresado, con su cita. */
  observed: IRCAObservedViolation[];
  /** Filas rechazadas (p. ej. cloro total que no es cloro residual libre). */
  rejected: Array<{ parameter: string; motivo: string }>;
  /** Avisos que acompañan al resultado (p. ej. E. coli presente, art. 11, par. 2). */
  notices: string[];
  /** Motivo cuando el desinfectante no está cubierto por el Cuadro 6. */
  uncovered?: string;
  /** Características del Cuadro 6 sobre las que se calculó. */
  calculatedOn: number;
  /** Total de características del Cuadro 6 (22). */
  totalCharacteristics: number;
  /** Suma de puntajes de las características analizadas (denominador). */
  analyzedScore: number;
  /** Nombres de las características del Cuadro 6 que no se analizaron. */
  notAnalyzed: string[];
  /** Parámetros del archivo/formulario que no se reconocieron como característica del Cuadro 6 ni como sustancia de los arts. 5/8. */
  unrecognized: string[];
  /** Resultados censurados que no permiten decidir el cumplimiento y se excluyeron del cálculo. */
  indeterminate: string[];
  /** Motivos por los que se aplicó IRCA = 100 (art. 13, parágrafo), con cita. */
  overrides: Array<{ motivo: string; cita: string }>;
  /** IRCA según la fórmula del art. 14, antes de aplicar el parágrafo del art. 13. */
  formulaValue: number;
  /** Recordatorio de alcance que debe mostrarse junto al resultado. */
  reminder: string;
}

/** Cobertura de un índice compuesto (WQI, DWQI): con cuántos de los parámetros del método se calculó. */
export interface IndexCoverage {
  used: number;
  total: number;
  /** Mínimo de parámetros por debajo del cual no se emite categoría (criterio de la herramienta). */
  minimum: number;
}

export interface IndexResult {
  /** `null` cuando no hay un valor que mostrar: IRCA sin análisis básico completo, o WQI/DWQI por debajo del mínimo del método. */
  value: number | null;
  category: string;
  riskLevel?: string;
  details: IndexDetail[];
  missingParameters?: string[];
  calculationDate: Date;
  /** Solo para IRCA: sobre qué se calculó y qué no cubre. */
  scope?: IRCAScope;
  /** Solo para WQI y DWQI: «calculado sobre N de M parámetros». */
  coverage?: IndexCoverage;
}

export interface IndexDetail {
  parameter: string;
  measuredValue: number;
  unit: string;
  standard?: number;
  standardDisplay?: string;
  complies: boolean;
  contribution?: number;
  qi?: number;
  weight?: number;
  value?: string; // Representación legible (ej: "Cumple", "No cumple", "Qi: 85.5")
  description?: string; // Descripción detallada opcional
}

export interface IRCAParameter {
  id?: string;
  /** Nombres alternativos aceptados al leer encabezados. */
  synonyms?: string[];
  name: string;
  unit: string;
  riskScore: number;
  minValue?: number;
  maxValue?: number;
  referenceNorm: string;
}

export interface WQIParameter {
  name: string;
  unit: string;
  weight: number;
  qiCurve: Array<{ value: number; qi: number }>;
}

export interface DWQIParameter {
  name: string;
  unit: string;
  standard: number; // Si (valor límite permisible)
  idealValue: number; // Vi (valor ideal, 0 para la mayoría)
  referenceNorm: string;
}

export interface NormProfile {
  id: string;
  name: string;
  country: Country;
  description: string;
  ircaParameters?: IRCAParameter[];
  wqiParameters?: WQIParameter[];
  dwqiParameters?: DWQIParameter[];
}

export interface ComparisonConfig {
  indexType: IndexType;
  samples: WaterSample[];
  groupBy: "date" | "location" | "country";
}

export interface ChartData {
  labels: string[];
  datasets: Array<{
    label: string;
    data: number[];
    backgroundColor?: string;
    borderColor?: string;
  }>;
}
