import { NextRequest, NextResponse } from "next/server";
import * as Sentry from "@sentry/nextjs";
import { prisma } from "@ia-next/database";
import { verifyAgentToken } from "@/lib/security/agent-token";
import { runAnalyticsRetention } from "@/lib/analytics/retention";

export const dynamic = "force-dynamic";

/**
 * ING-B6b: huella duradera de cada ejecución. Los registros de Vercel solo duran ~1 h, así que cada
 * ejecución escribe una fila en `system_logs` (solo contadores y modo; sin datos personales). Para
 * leerla: SELECT created_at, context FROM system_logs WHERE message = 'analytics-retention' ORDER BY created_at DESC;
 * Escribirla es de mejor esfuerzo: si falla, no cambia el resultado de la ejecución.
 */
async function recordRun(level: "INFO" | "ERROR", context: Record<string, string | number | boolean>) {
  try {
    await prisma.systemLog.create({
      data: {
        level,
        message: "analytics-retention",
        context: { ...context, at: new Date().toISOString() },
        endpoint: "/api/cron/analytics-retention",
        method: "GET",
      },
    });
  } catch (error) {
    Sentry.captureException(error, { tags: { task: "analytics_retention_trace" } });
  }
}

/**
 * ING-B6: tarea programada (vercel.json) que aplica la retención de 12 meses a
 * `tool_analytics`. Vercel la llama con `Authorization: Bearer <CRON_SECRET>`.
 *
 * Sin CRON_SECRET configurada responde 503 y no hace nada (nunca queda abierta).
 * En modo "report" (por defecto) solo cuenta; ver lib/analytics/retention.ts.
 */
export async function GET(request: NextRequest) {
  const auth = verifyAgentToken(request.headers.get("authorization"), process.env.CRON_SECRET);
  if (auth === "not-configured") {
    return NextResponse.json({ error: "No disponible." }, { status: 503 });
  }
  if (auth !== "valid") {
    return NextResponse.json({ error: "No autorizado." }, { status: 401 });
  }

  try {
    const report = await runAnalyticsRetention(prisma);
    console.info(
      `[analytics-retention] mode=${report.mode} total=${report.total} expired=${report.expired} deleted=${report.deleted}`,
    );
    await recordRun("INFO", {
      mode: report.mode,
      total: report.total,
      expired: report.expired,
      deleted: report.deleted,
      oldest: report.oldest ?? "none",
    });
    return NextResponse.json(report, { headers: { "Cache-Control": "no-store" } });
  } catch (error) {
    Sentry.captureException(error, { tags: { task: "analytics_retention" } });
    await recordRun("ERROR", { failed: true, error: error instanceof Error ? error.name.slice(0, 40) : "unknown" });
    return NextResponse.json({ error: "No se pudo aplicar la retención." }, { status: 500 });
  }
}
