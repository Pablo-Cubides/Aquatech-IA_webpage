/**
 * ING-B6: retención de la analítica de uso. La política de privacidad promete
 * «Datos de Uso: máximo 12 meses»; este módulo es lo único que borra `tool_analytics`.
 *
 * Dos modos: "report" (por defecto) solo cuenta; "delete" borra lo que pasa del plazo.
 * El modo lo fija la variable ANALYTICS_RETENTION_MODE y solo el valor exacto "delete"
 * activa el borrado: cualquier otro (vacío, mal escrito) deja el modo informe.
 */

export const RETENTION_MONTHS = 12;

export type RetentionMode = "report" | "delete";

export interface RetentionDb {
  toolAnalytics: {
    count(args?: { where?: { createdAt?: { lt: Date } } }): Promise<number>;
    findFirst(args: { orderBy: { createdAt: "asc" }; select: { createdAt: true } }): Promise<{ createdAt: Date } | null>;
    deleteMany(args: { where: { createdAt: { lt: Date } } }): Promise<{ count: number }>;
  };
}

export interface RetentionReport {
  mode: RetentionMode;
  cutoff: string;
  total: number;
  expired: number;
  oldest: string | null;
  deleted: number;
}

export function retentionMode(raw: string | undefined = process.env.ANALYTICS_RETENTION_MODE): RetentionMode {
  return raw === "delete" ? "delete" : "report";
}

/** Fecha límite: lo anterior a ella ya pasó los 12 meses. Calendario UTC. */
export function retentionCutoff(now: Date = new Date()): Date {
  const cutoff = new Date(now.getTime());
  cutoff.setUTCMonth(cutoff.getUTCMonth() - RETENTION_MONTHS);
  return cutoff;
}

export async function runAnalyticsRetention(
  db: RetentionDb,
  mode: RetentionMode = retentionMode(),
  now: Date = new Date(),
): Promise<RetentionReport> {
  const cutoff = retentionCutoff(now);
  const [total, expired, first] = await Promise.all([
    db.toolAnalytics.count(),
    db.toolAnalytics.count({ where: { createdAt: { lt: cutoff } } }),
    db.toolAnalytics.findFirst({ orderBy: { createdAt: "asc" }, select: { createdAt: true } }),
  ]);

  let deleted = 0;
  if (mode === "delete" && expired > 0) {
    deleted = (await db.toolAnalytics.deleteMany({ where: { createdAt: { lt: cutoff } } })).count;
  }

  return {
    mode,
    cutoff: cutoff.toISOString(),
    total,
    expired,
    oldest: first ? first.createdAt.toISOString() : null,
    deleted,
  };
}
