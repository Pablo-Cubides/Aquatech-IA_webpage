/**
 * getClientIP de apps/api (A5, plan de cierre 2026): solo se confía en la cabecera que fija la infraestructura.
 * En Vercel, `cf-connecting-ip` y `true-client-ip` las puede escribir el cliente; no cuentan. IPs de documentación (RFC 5737).
 */
import { afterEach, describe, expect, it, vi } from "vitest";

vi.mock("./logger", () => ({ logger: { error: vi.fn(), warn: vi.fn() } }));

import { getClientIP } from "./rate-limit";

const request = (init: Record<string, string>) => new Request("http://localhost/api/x", { headers: init });

afterEach(() => vi.unstubAllEnvs());

describe("getClientIP (apps/api) en Vercel", () => {
  const onVercel = () => {
    vi.stubEnv("VERCEL", "1");
    vi.stubEnv("TRUST_PROXY_HEADERS", "");
  };

  it("usa x-vercel-forwarded-for, la que sobrescribe la plataforma", () => {
    onVercel();
    expect(getClientIP(request({ "x-vercel-forwarded-for": "203.0.113.9" }))).toBe("203.0.113.9");
  });

  it("un cf-connecting-ip o true-client-ip escrito por el cliente NO sustituye la IP real", () => {
    onVercel();
    const r = request({
      "x-vercel-forwarded-for": "203.0.113.9",
      "cf-connecting-ip": "198.51.100.77",
      "true-client-ip": "198.51.100.78",
    });
    expect(getClientIP(r)).toBe("203.0.113.9");
  });

  it("si solo llegan cf-connecting-ip y true-client-ip, no se usan", () => {
    onVercel();
    expect(getClientIP(request({ "cf-connecting-ip": "198.51.100.77", "true-client-ip": "198.51.100.78" }))).toBe("unknown");
  });

  it("cae a x-real-ip y luego a x-forwarded-for; ignora lo que no es una IP", () => {
    onVercel();
    expect(getClientIP(request({ "x-real-ip": "203.0.113.20", "x-forwarded-for": "203.0.113.21" }))).toBe("203.0.113.20");
    expect(getClientIP(request({ "x-forwarded-for": "203.0.113.21, 10.0.0.1" }))).toBe("203.0.113.21");
    expect(getClientIP(request({ "x-vercel-forwarded-for": "no-es-una-ip" }))).toBe("unknown");
  });
});

describe("getClientIP (apps/api) fuera de Vercel", () => {
  it("sin declarar el proxy no se confía en ninguna cabecera", () => {
    vi.stubEnv("VERCEL", "");
    vi.stubEnv("VERCEL_ENV", "");
    vi.stubEnv("TRUST_PROXY_HEADERS", "");
    const r = request({ "x-vercel-forwarded-for": "203.0.113.9", "x-forwarded-for": "203.0.113.10", "cf-connecting-ip": "198.51.100.77" });
    expect(getClientIP(r)).toBe("unknown");
  });

  it("con TRUST_PROXY_HEADERS=true se leen las reenviadas, pero no cf-connecting-ip", () => {
    vi.stubEnv("VERCEL", "");
    vi.stubEnv("VERCEL_ENV", "");
    vi.stubEnv("TRUST_PROXY_HEADERS", "true");
    expect(getClientIP(request({ "x-forwarded-for": "203.0.113.10, 10.0.0.1" }))).toBe("203.0.113.10");
    expect(getClientIP(request({ "cf-connecting-ip": "198.51.100.77" }))).toBe("unknown");
  });
});
