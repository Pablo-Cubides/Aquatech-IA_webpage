import { describe, expect, it } from "vitest";
import { BoundedTtlCache, listCountries, resolveCountryFile } from "../norms-data";

describe("resolveCountryFile (A5)", () => {
  it("resuelve un país real dentro de la carpeta del dominio", () => {
    const r = resolveCountryFile("agua", " Colombia ");
    expect(r.ok).toBe(true);
    if (r.ok) {
      expect(r.slug).toBe("colombia");
      expect(r.file.replace(/\\/g, "/")).toMatch(/data\/json\/agua\/colombia\.json$/);
    }
  });

  it("solo existen como países los archivos .json (no las carpetas «_invalid» ni similares)", () => {
    const paises = listCountries("calidad-aire");
    expect(paises).toContain("colombia");
    expect(paises.every((p) => /^[a-z0-9-]+$/.test(p))).toBe(true);
    expect(resolveCountryFile("calidad-aire", "_invalid").ok).toBe(false);
  });

  it.each(["", "   ", "..", "../x", "a/b", "a\\b", "a.b", "-a", "a-", "a--b", "a_b", "é", "x".repeat(41)])("rechaza %j con 400", (pais) => {
    const r = resolveCountryFile("agua", pais);
    expect(r.ok).toBe(false);
    if (!r.ok) expect(r.status).toBe(400);
  });
});

describe("BoundedTtlCache (A5)", () => {
  it("no pasa del máximo: al llenarse descarta la entrada más antigua", () => {
    const cache = new BoundedTtlCache<number>(3, 60_000);
    for (let i = 0; i < 1000; i++) cache.set(`k${i}`, i);
    expect(cache.size).toBe(3);
    expect(cache.get("k0")).toBeNull();
    expect(cache.get("k999")).toBe(999);
  });

  it("reescribir una clave no hace crecer la caché", () => {
    const cache = new BoundedTtlCache<number>(2, 60_000);
    cache.set("a", 1);
    cache.set("a", 2);
    expect(cache.size).toBe(1);
    expect(cache.get("a")).toBe(2);
  });

  it("las entradas vencen", async () => {
    const cache = new BoundedTtlCache<number>(2, 5);
    cache.set("a", 1);
    await new Promise((r) => setTimeout(r, 20));
    expect(cache.get("a")).toBeNull();
    expect(cache.size).toBe(0);
  });
});
