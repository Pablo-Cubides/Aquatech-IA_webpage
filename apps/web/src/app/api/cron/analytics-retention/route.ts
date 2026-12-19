import { NextRequest, NextResponse } from "next/server";
import * as Sentry from "@sentry/nextjs";
import { prisma } from "@ia-next/database";
import { verifyAgentToken } from "@/lib/security/agent-token";
import { runAnalyticsRetention } from "@/lib/analytics/retention";

export const dynamic = "force-dynamic";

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
    return NextResponse.json(report, { headers: { "Cache-Control": "no-store" } });
  } catch (error) {
    Sentry.captureException(error, { tags: { task: "analytics_retention" } });
    return NextResponse.json({ error: "No se pudo aplicar la retención." }, { status: 500 });
  }
}
