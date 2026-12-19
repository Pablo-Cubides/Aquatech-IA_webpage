import { NextResponse } from "next/server";
import { getServerSession } from "next-auth/next";
import { authOptions } from "@/lib/auth";
import { isAdminInDatabase } from "@/lib/security/admin-session";

/**
 * ING-D2: autorización común de las rutas de API de administración. Solo entra el rol ADMIN,
 * leído de la base de datos (SEC-004), no del JWT. Las respuestas son neutras: no dicen qué rol
 * haría falta ni nada de la cuenta.
 */
export async function requireAdminApi(): Promise<{ ok: true } | { ok: false; response: NextResponse }> {
  const session = await getServerSession(authOptions);
  if (!session?.user?.id) {
    return { ok: false, response: NextResponse.json({ error: "No autorizado" }, { status: 401 }) };
  }
  if (!(await isAdminInDatabase(session.user.id))) {
    return { ok: false, response: NextResponse.json({ error: "Prohibido" }, { status: 403 }) };
  }
  return { ok: true };
}
