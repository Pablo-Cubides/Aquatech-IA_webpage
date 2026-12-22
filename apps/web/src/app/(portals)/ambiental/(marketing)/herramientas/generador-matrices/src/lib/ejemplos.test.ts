/**
 * ING-H1: los ejemplos resueltos de las tres matrices. Las cuentas se rehacen aquí a mano (sin las funciones del generador)
 * para que Rigor y la prueba coincidan, y el enlace a la comparación debe apuntar a un artículo publicado.
 */
import { describe, expect, it } from "vitest";
import { getStaticArticles } from "@/lib/blog-articles";
import { ENLACE_COMPARACION, ejemploBattelle, ejemploConesa, ejemploLeopold } from "./ejemplos";

describe("ejemplos resueltos de las matrices", () => {
  it("Leopold: S = |magnitud| × importancia, a mano", () => {
    const { filas, prioritario } = ejemploLeopold();
    expect(filas).toHaveLength(4);
    expect(filas.map((f) => f.S)).toEqual([8 * 9, 6 * 9, 3 * 6, 7 * 8]);
    expect(filas.map((f) => f.S)).toEqual([72, 54, 18, 56]);
    expect(prioritario.accion).toBe("Desmonte y limpieza");
  });

  it("Conesa: I = 3×IN + 2×EX + MO + PE + RV + SI + AC + EF + PR + MC y su categoría, a mano", () => {
    const { filas } = ejemploConesa();
    expect(filas).toHaveLength(4);
    const esperado = [
      { I: 24 + 4 + 4 + 4 + 4 + 1 + 4 + 4 + 4 + 4, categoria: "Severo" },
      { I: 12 + 8 + 4 + 2 + 2 + 2 + 1 + 4 + 1 + 2, categoria: "Moderado" },
      { I: 6 + 4 + 2 + 1 + 1 + 1 + 1 + 4 + 2 + 1, categoria: "Irrelevante" },
      { I: 12 + 4 + 2 + 4 + 4 + 1 + 4 + 4 + 1 + 1, categoria: "Moderado" },
    ];
    expect(filas.map((f) => ({ I: f.I, categoria: f.categoria }))).toEqual(esperado);
    expect(filas.map((f) => f.I)).toEqual([57, 38, 23, 37]);
  });

  it("Battelle: UIA = UIP × (con − sin) = PIA con − PIA sin, y el total cuadra", () => {
    const { filas, totalUia, totalUip } = ejemploBattelle();
    expect(filas.map((f) => f.uia)).toEqual([120 * (2 - 3), 90 * (2 - 4), 80 * (3 - 4), 60 * (4 - 2)]);
    for (const f of filas) expect(f.pia_con - f.pia_sin).toBe(f.uia);
    expect(totalUia).toBe(-120 - 180 - 80 + 120);
    expect(totalUia).toBe(-260);
    expect(totalUip).toBe(350);
    expect(filas.reduce((s, f) => s + f.pia_con, 0) - filas.reduce((s, f) => s + f.pia_sin, 0)).toBe(totalUia);
  });

  it("el enlace a la comparación apunta a un artículo publicado del portal Ambiental", () => {
    const slug = ENLACE_COMPARACION.replace("/ambiental/blog/", "");
    expect(getStaticArticles("ambiental").some((a) => a.slug === slug)).toBe(true);
  });
});
