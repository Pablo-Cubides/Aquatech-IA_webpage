/**
 * ING-V2: las rutas que sirven archivos del repositorio (países, sectores, normas) devuelven `Cache-Control` público de la red,
 * de modo que una visita repetida no ejecuta la función. Se prueba el manejador real, y que los errores NO se cacheen.
 */
import { describe, expect, it } from "vitest";
import { GET as paises } from "./paises/route";
import { GET as sectores } from "./sectores/route";
import { GET as normas } from "./normas/route";

const CACHE_PUBLICA = /^public, s-maxage=3600, stale-while-revalidate=3600$/;

describe("caché de red en las rutas de datos del repositorio", () => {
  it("/api/paises cachea la respuesta correcta", async () => {
    const res = await paises(new Request("http://localhost/api/paises?dominio=calidad-aire"));
    expect(res.status).toBe(200);
    expect(res.headers.get("cache-control")).toMatch(CACHE_PUBLICA);
  });

  it("/api/sectores cachea la respuesta correcta", async () => {
    const res = await sectores(new Request("http://localhost/api/sectores?dominio=calidad-aire&pais=colombia"));
    expect(res.status).toBe(200);
    expect(res.headers.get("cache-control")).toMatch(CACHE_PUBLICA);
  });

  it("/api/normas cachea la respuesta correcta, también la que sale de la memoria del proceso", async () => {
    const url = "http://localhost/api/normas?dominio=calidad-aire&pais=colombia";
    const primera = await normas(new Request(url));
    const segunda = await normas(new Request(url));
    expect(primera.status).toBe(200);
    expect(segunda.status).toBe(200);
    expect(primera.headers.get("cache-control")).toMatch(CACHE_PUBLICA);
    expect(segunda.headers.get("cache-control")).toMatch(CACHE_PUBLICA);
  });

  it("los errores (400/404) no llevan caché pública", async () => {
    const sinDominio = await paises(new Request("http://localhost/api/paises"));
    const dominioMalo = await sectores(new Request("http://localhost/api/sectores?dominio=nada&pais=colombia"));
    const normaMala = await normas(new Request("http://localhost/api/normas?dominio=nada&pais=colombia"));
    for (const res of [sinDominio, dominioMalo, normaMala]) {
      expect(res.status).toBeGreaterThanOrEqual(400);
      expect(res.headers.get("cache-control") ?? "").not.toMatch(/s-maxage/);
    }
  });
});
