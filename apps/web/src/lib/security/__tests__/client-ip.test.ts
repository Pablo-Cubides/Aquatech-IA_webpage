/**
 * getClientIP (A5, plan de cierre 2026): solo se confía en la cabecera que fija la infraestructura.
 * En Vercel, `cf-connecting-ip` y `true-client-ip` las puede escribir el cliente; no cuentan. IPs de documentación (RFC 5737).
 */
import { afterEach, describe, expect, it, vi } from "vitest";

vi.mock("@/lib/security/rate-limit-postgres", () => ({ incrementWindow: vi.fn() }));
vi.mock("@/lib/logger", () => ({ logger: { error: vi.fn(), warn: vi.fn(), info: vi.fn(), debug: vi.fn() } }));

import { getClientIP } from "@/lib/security/rate-limit";

const headers = (init: Record<string, string>) => new Headers(init);

afterEach(() => vi.unstubAllEnvs());

describe("getClientIP en Vercel", () => {
  const onVercel = () => {
    vi.stubEnv("VERCEL", "1");
    vi.stubEnv("TRUST_PROXY_HEADERS", "");
  };

  it("usa x-vercel-forwarded-for, la que sobrescribe la plataforma", () => {
    onVercel();
    expect(getClientIP(headers({ "x-vercel-forwarded-for": "203.0.113.9" }))).toBe("203.0.113.9");
  });

  it("un cf-connecting-ip o true-client-ip escrito por el cliente NO sustituye la IP real", () => {
    onVercel();
    const h = headers({
      "x-vercel-forwarded-for": "203.0.113.9",
      "cf-connecting-ip": "198.51.100.77",
      "true-client-ip": "198.51.100.78",
    });
    expect(getClientIP(h)).toBe("203.0.113.9");
  });

  it("si solo llegan cf-connecting-ip y true-client-ip, no se usan", () => {
    onVercel();
    expect(getClientIP(headers({ "cf-connecting-ip": "198.51.100.77", "true-client-ip": "198.51.100.78" }))).toBe("unknown");
  });

  it("sin x-vercel-forwarded-for, cae a x-real-ip y luego a x-forwarded-for (también fijadas por Vercel)", () => {
    onVercel();
    expect(getClientIP(headers({ "x-real-ip": "203.0.113.20", "x-forwarded-for": "203.0.113.21" }))).toBe("203.0.113.20");
    expect(getClientIP(headers({ "x-forwarded-for": "203.0.113.21, 10.0.0.1" }))).toBe("203.0.113.21");
  });

  it("ignora valores que no son una IP", () => {
    onVercel();
    expect(getClientIP(headers({ "x-vercel-forwarded-for": "no-es-una-ip" }))).toBe("unknown");
    expect(getClientIP(headers({ "x-vercel-forwarded-for": "<script>alert(1)</script>" }))).toBe("unknown");
  });

  it("VERCEL_ENV también identifica el entorno de Vercel", () => {
    vi.stubEnv("VERCEL", "");
    vi.stubEnv("VERCEL_ENV", "production");
    expect(getClientIP(headers({ "x-vercel-forwarded-for": "203.0.113.9" }))).toBe("203.0.113.9");
  });
});

describe("getClientIP fuera de Vercel", () => {
  it("sin declarar el proxy no se confía en ninguna cabecera (ni siquiera x-vercel-forwarded-for)", () => {
    vi.stubEnv("VERCEL", "");
    vi.stubEnv("VERCEL_ENV", "");
    vi.stubEnv("TRUST_PROXY_HEADERS", "");
    const h = headers({
      "x-vercel-forwarded-for": "203.0.113.9",
      "x-forwarded-for": "203.0.113.10",
      "x-real-ip": "203.0.113.11",
      "cf-connecting-ip": "198.51.100.77",
    });
    expect(getClientIP(h)).toBe("unknown");
  });

  it("con TRUST_PROXY_HEADERS=true se leen x-forwarded-for y x-real-ip, pero no cf-connecting-ip", () => {
    vi.stubEnv("VERCEL", "");
    vi.stubEnv("VERCEL_ENV", "");
    vi.stubEnv("TRUST_PROXY_HEADERS", "true");
    expect(getClientIP(headers({ "x-forwarded-for": "203.0.113.10, 10.0.0.1" }))).toBe("203.0.113.10");
    expect(getClientIP(headers({ "x-real-ip": "203.0.113.11" }))).toBe("203.0.113.11");
    expect(getClientIP(headers({ "cf-connecting-ip": "198.51.100.77", "true-client-ip": "198.51.100.78" }))).toBe("unknown");
  });
});
