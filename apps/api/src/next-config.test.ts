/**
 * Cabeceras de seguridad y X-Powered-By de apps/api (A5, plan de cierre 2026).
 */
import { describe, expect, it } from "vitest";
// @ts-expect-error — el archivo de configuración es .mjs sin declaraciones de tipos.
import nextConfig, { apiSecurityHeaders } from "../next.config.mjs";

describe("next.config de apps/api", () => {
  it("no anuncia X-Powered-By", () => {
    expect(nextConfig.poweredByHeader).toBe(false);
  });

  it("aplica las cabeceras de seguridad a todas las rutas", async () => {
    const rules = await nextConfig.headers();
    expect(rules).toHaveLength(1);
    expect(rules[0].source).toBe("/:path*");
    const byKey = new Map<string, string>(rules[0].headers.map((h: { key: string; value: string }) => [h.key, h.value]));
    expect(byKey.get("X-Content-Type-Options")).toBe("nosniff");
    expect(byKey.get("X-Frame-Options")).toBe("DENY");
    expect(byKey.get("Referrer-Policy")).toBe("no-referrer");
    expect(byKey.get("Strict-Transport-Security")).toMatch(/max-age=\d{8,}/);
    expect(byKey.get("Permissions-Policy")).toContain("camera=()");
    expect(byKey.get("Content-Security-Policy")).toMatch(/default-src 'none'/);
    expect(byKey.get("Content-Security-Policy")).toMatch(/frame-ancestors 'none'/);
    expect(apiSecurityHeaders.length).toBe(rules[0].headers.length);
  });

  it("conserva el rewrite de /health", async () => {
    expect(await nextConfig.rewrites()).toEqual([{ source: "/health", destination: "/api/health" }]);
  });
});
