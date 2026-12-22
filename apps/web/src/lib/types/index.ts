/**
 * Tipos para el sistema de herramientas
 */

export interface Tool {
  slug: string;
  name: string;
  description: string;
  image?: string;
  icon?: string;
  type: "public" | "private";
  url: string;
  owner: string;
  version: string;
  status: "stable" | "beta" | "deprecated";
  portal: "ia" | "ambiental";
  /**
   * Slugs de artículos YA publicados (mismo portal) a los que enlaza la herramienta, como máximo 3 (RED-009 C5.3).
   * Un mapa de datos, no enlaces escritos a mano en cada página: `ToolSeoBlock` los resuelve contra el registro de
   * artículos, y una prueba exige que existan.
   */
  relatedArticles?: string[];
  seo: {
    title: string;
    description: string;
    keywords: string[];
  };
}

/**
 * Tipos para normas-ambientales tool
 */

export const SECTOR_NORMALIZATION_MAP: Record<string, string> = {
  agua: "water",
  aire: "air",
  suelo: "soil",
  energia: "energy",
  residuos: "waste",
};

export interface WaterUseSector {
  id: string;
  name?: string;
  nombre?: string;
  description?: string;
  descripcion?: string;
  icon?: string;
}

export const WATER_USE_SECTORS: WaterUseSector[] = [
  { id: "industrial", name: "Industrial" },
  { id: "agricultural", name: "Agricultural" },
  { id: "domestic", name: "Domestic" },
  { id: "recreational", name: "Recreational" },
];

export type RegulatorySource = "national" | "regional" | "local";

/**
 * Country information from normas-ambientales API
 */
export interface Country {
  code: string;
  name: string;
  flag?: string;
  [key: string]: string | undefined;
}

/**
 * Country standards data - collection of water quality and environmental standards
 */
export interface WaterQualityRecord {
  parameter?: string;
  parametro?: string;
  limit?: string | number;
  limite?: string | number;
  unit?: string;
  unidad?: string;
  notes?: string[] | string;
  notas?: string[] | string;
  _sector?: string;
  categoria?: string;
  [key: string]: string | number | string[] | undefined;
}

export interface CountryStandards {
  records?: WaterQualityRecord[];
  registros?: WaterQualityRecord[];
  country?: string;
  domain?: string;
  dominio?: string;
  lastUpdate?: string;
  version?: string;
  [key: string]: WaterQualityRecord[] | string | undefined;
}

/**
 * Tipos para autenticación y perfil de usuario
 */

export interface UserProfile {
  uid: string;
  email: string;
  displayName?: string;
  username?: string;
  photoURL?: string;
  bio?: string;
  location?: string;
  website?: string;
  interests: string[];
  goals?: string;
  credits: number;
  createdAt: Date;
  updatedAt: Date;
}

/**
 * Tipos para cursos
 */

export interface Course {
  id: string;
  title: string;
  platform: string;
  url: string;
  badge?: "new" | "popular";
  portal: "ia" | "ambiental";
}

/**
 * Tipos para analítica
 */

export type AnalyticsEvent =
  | "tool_opened"
  | "tool_ready"
  | "tool_error"
  | "auth_login"
  | "auth_register"
  | "profile_saved";

export interface AnalyticsPayload {
  event: AnalyticsEvent;
  data?: Record<string, unknown>;
  timestamp: Date;
}

/**
 * Tipos para mensajes postMessage iframe
 */

export interface IframeMessage {
  type: "ready" | "resize" | "error" | "ping";
  data?: {
    height?: number;
    message?: string;
  };
}

/**
 * Common UI states
 */

export type LoadingState = "idle" | "loading" | "success" | "error";

export interface UIState {
  loading: LoadingState;
  error?: string;
}
