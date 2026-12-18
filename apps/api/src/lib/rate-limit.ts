import { Ratelimit } from "@upstash/ratelimit";
import { Redis } from "@upstash/redis";
import { logger } from "./logger";

function getErrorMessage(error: unknown): string {
  if (error instanceof Error) {
    return error.message;
  }
  return "Unknown error";
}

// Lazy initialization — avoids crash at build time when env vars are absent
let _redis: Redis | null = null;
let _ratelimits: ReturnType<typeof createRatelimits> | null = null;

function getRedis(): Redis {
  if (!_redis) {
    const url = process.env.UPSTASH_REDIS_REST_URL;
    const token = process.env.UPSTASH_REDIS_REST_TOKEN;
    if (!url || !token) {
      throw new Error(
        "UPSTASH_REDIS_REST_URL or UPSTASH_REDIS_REST_TOKEN is not configured",
      );
    }
    _redis = new Redis({ url, token });
  }
  return _redis;
}

function createRatelimits(redis: Redis) {
  return {
    // API requests: 100 requests per minute per IP
    api: new Ratelimit({
      redis,
      limiter: Ratelimit.slidingWindow(100, "1 m"),
      analytics: true,
      prefix: "ratelimit:api",
    }),

    grade: new Ratelimit({
      redis,
      limiter: Ratelimit.slidingWindow(10, "1 m"),
      analytics: false,
      prefix: "ratelimit:grade",
    }),

    // Email sending: 10 emails per hour per user
    email: new Ratelimit({
      redis,
      limiter: Ratelimit.slidingWindow(10, "1 h"),
      analytics: true,
      prefix: "ratelimit:email",
    }),

    // Auth attempts: 10 attempts per 15 minutes per IP
    auth: new Ratelimit({
      redis,
      limiter: Ratelimit.slidingWindow(10, "15 m"),
      analytics: true,
      prefix: "ratelimit:auth",
    }),

    // Tool usage: Based on user credits (no hard limit, but logged)
    tool: new Ratelimit({
      redis,
      limiter: Ratelimit.slidingWindow(1000, "1 d"),
      analytics: true,
      prefix: "ratelimit:tool",
    }),
  };
}

type RatelimitType = keyof ReturnType<typeof createRatelimits>;

/**
 * Política cuando el almacén de límites falla (SEC-002). CRITERIO ÚNICO, el mismo que apps/web
 * (`failureMode` en apps/web/src/lib/security/rate-limit.ts):
 *  - "closed" (por defecto): se deniega. Autenticación, correo, escritura, coste.
 *  - "open": solo declarado aquí, de forma explícita y justificada. Nunca se infiere del nombre
 *    del identificador ni de listas implícitas. Al añadir un tipo nuevo el compilador obliga a
 *    elegir (Record exhaustivo).
 */
type FailureMode = "closed" | "open";

function failureModeFor(limitType: RatelimitType): FailureMode {
  const modes: Record<RatelimitType, FailureMode> = {
    // Tráfico general y aquaquiz (alta por PIN, sin cuenta): una caída del almacén no debe parar
    // una clase en vivo. Riesgo aceptado y registrado: sin almacén no hay límite en esas rutas.
    api: "open",
    // ADR-0013: los contadores de calificaciones fallan cerrado. Solo en desarrollo/pruebas
    // (sin Redis local) se permite abrir para poder trabajar.
    grade: process.env.NODE_ENV === "production" ? "closed" : "open",
    email: "closed",
    auth: "closed",
    // Sin llamadores hoy; cerrado por defecto hasta que alguien justifique otra cosa.
    tool: "closed",
  };
  return modes[limitType];
}

function getRatelimits() {
  if (!_ratelimits) {
    _ratelimits = createRatelimits(getRedis());
  }
  return _ratelimits;
}

export async function checkRateLimit(
  limitType: RatelimitType,
  identifier: string,
  context?: Record<string, unknown>,
): Promise<{
  success: boolean;
  limit: number;
  remaining: number;
  reset: Date;
}> {
  try {
    const ratelimit = getRatelimits()[limitType];
    const { success, limit, remaining, reset } =
      await ratelimit.limit(identifier);

    if (!success) {
      // Sin `identifier`: lleva la IP del cliente (y en `grade` puede llevar un código de estudiante).
      await logger.warn("Rate limit exceeded", {
        limitType,
        limit,
        remaining,
        reset: new Date(reset).toISOString(),
        ...context,
      });
    }

    return { success, limit, remaining, reset: new Date(reset) };
  } catch (error: unknown) {
    // Si el almacén falla se aplica la política declarada en failureModeFor (cerrado por defecto)
    await logger.error("Rate limit check failed", {
      limitType,
      error: getErrorMessage(error),
      ...context,
    });

    return {
      success: failureModeFor(limitType) === "open",
      limit: 0,
      remaining: 0,
      reset: new Date(),
    };
  }
}

export async function acquireWebhookReplayLock(
  source: string,
  eventId: string,
  ttlSeconds = 60 * 60,
): Promise<"acquired" | "duplicate" | "error"> {
  try {
    if (!eventId.trim()) {
      return "error";
    }

    const key = `webhook:event:${source}:${eventId}`;
    const result = await getRedis().set(key, "1", { ex: ttlSeconds, nx: true });
    return result === "OK" ? "acquired" : "duplicate";
  } catch (error: unknown) {
    await logger.warn("Webhook replay lock acquisition failed", {
      source,
      eventId,
      error: getErrorMessage(error),
    });
    return "error";
  }
}

/** Verdadero cuando el código corre en la infraestructura de Vercel, que fija las cabeceras de IP del cliente. */
function isVercelRuntime(): boolean {
  return process.env.VERCEL === "1" || Boolean(process.env.VERCEL_ENV);
}

// Helper function to get client IP address
export function getClientIP(request: Request): string {
  const trustForwardedHeaders = process.env.TRUST_PROXY_HEADERS === "true";

  const isValidIp = (candidate: string): boolean => {
    const ip = candidate.trim();
    if (!ip) return false;

    const isIpv4 =
      /^(25[0-5]|2[0-4]\d|1?\d?\d)(\.(25[0-5]|2[0-4]\d|1?\d?\d)){3}$/.test(ip);
    const isIpv6 = /^[0-9a-f:]+$/i.test(ip) && ip.includes(":");

    return isIpv4 || isIpv6;
  };

  const pickIp = (headerValue: string | null): string | null => {
    if (!headerValue) return null;

    const candidates = headerValue
      .split(",")
      .map((part) => part.trim())
      .filter(Boolean);

    for (const candidate of candidates) {
      if (isValidIp(candidate)) {
        return candidate;
      }
    }

    return null;
  };

  // Solo se confía en una cabecera de IP que fija la infraestructura (A5, plan de cierre 2026). `cf-connecting-ip` y
  // `true-client-ip` ya no se leen: en Vercel las puede escribir el propio cliente y esquivarían el límite de uso.
  // En Vercel la plataforma sobrescribe `x-vercel-forwarded-for` (y también `x-real-ip` y `x-forwarded-for`).
  // Fuera de Vercel solo se leen las cabeceras reenviadas si se declara el proxy con TRUST_PROXY_HEADERS=true.
  if (isVercelRuntime()) {
    for (const name of ["x-vercel-forwarded-for", "x-real-ip", "x-forwarded-for"]) {
      const ip = pickIp(request.headers.get(name));
      if (ip) {
        return ip;
      }
    }
  }

  if (trustForwardedHeaders) {
    const forwardedHeaders = [
      request.headers.get("x-forwarded-for"),
      request.headers.get("x-real-ip"),
      request.headers.get("x-client-ip"),
    ];

    for (const headerValue of forwardedHeaders) {
      const ip = pickIp(headerValue);
      if (ip) {
        return ip;
      }
    }
  }

  return "unknown";
}

// Backward compatibility
export class RateLimit {
  async limit(identifier: string) {
    const result = await checkRateLimit("api", identifier);
    return {
      success: result.success,
      limit: result.limit,
      remaining: result.remaining,
    };
  }
}

export const rateLimit = new RateLimit();
