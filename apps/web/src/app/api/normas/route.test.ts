/**
 * Prueba del efecto de /api/normas por donde va el visitante (ING-003).
 *
 * Origen: las correcciones de la Res. 2254 (PM10 75 y PM2.5 37 vigentes desde 2018) se aplicaron en
 * `public/data/**`, una copia que ningún código lee, mientras la API servía `data/json/**` con los
 * límites «a partir de 2030». El dato correcto estaba en un archivo, no en la respuesta. Estas pruebas
 * llaman al manejador real de la ruta, no leen el JSON.
 *
 * Y una guarda de las dos copias: mientras existan, no pueden diverger.
 */
import { readdirSync, readFileSync, statSync } from "node:fs";
import { join, resolve, sep } from "node:path";
import { describe, expect, it } from "vitest";
import { GET } from "./route";

const RAIZ_WEB = resolve(__dirname, "../../../..");

type Registro = { parameter: string; limit: string | number; notes?: string | string[] };

async function consultar(consulta: string): Promise<{ status: number; registros: Registro[]; texto: string }> {
  const res = await GET(new Request(`http://localhost/api/normas?${consulta}`));
  const cuerpo = await res.json();
  return { status: res.status, registros: cuerpo.records ?? [], texto: JSON.stringify(cuerpo) };
}

describe("/api/normas: calidad del aire de Colombia (Res. 2254/2017)", () => {
  it("devuelve los límites vigentes desde 2018: PM10 75 y PM2.5 37 µg/m³ en 24 h", async () => {
    const { status, registros, texto } = await consultar("dominio=calidad-aire&pais=colombia");
    expect(status).toBe(200);
    const limite = (parametro: string, valor: string) =>
      registros.find((r) => r.parameter === parametro && String(r.limit).startsWith(valor));
    const pm10 = limite("PM10", "75");
    const pm25 = limite("PM2.5", "37");
    expect(pm10, "PM10 75 µg/m³ ausente de la respuesta").toBeDefined();
    expect(pm25, "PM2.5 37 µg/m³ ausente de la respuesta").toBeDefined();
    expect(JSON.stringify(pm10)).toMatch(/VIGENTE desde 1-jul-2018/);
    expect(JSON.stringify(pm25)).toMatch(/VIGENTE desde 1-jul-2018/);
    // Lo de 2030 sigue, pero rotulado como futuro, no como la norma vigente.
    expect(texto).toMatch(/FUTURO/);
  });

  it("los valores de 2030 nunca aparecen sin decir que son futuros", async () => {
    const { registros } = await consultar("dominio=calidad-aire&pais=colombia");
    const con2030 = registros.filter((r) => /2030/.test(JSON.stringify(r)));
    expect(con2030.length).toBeGreaterThan(0);
    for (const r of con2030) expect(JSON.stringify(r), r.parameter).toMatch(/FUTURO|A 2030 baja|a 2030/i);
  });
});

describe("/api/normas: agua de Colombia (RIGOR-002)", () => {
  const dato = (registros: Registro[], parametro: string) => registros.find((r) => r.parameter === parametro);

  it("reúso agrícola: plomo 5,0 mg/L y los parámetros que la norma no tiene ya no están", async () => {
    const { status, registros } = await consultar("dominio=agua&pais=colombia&sector=reuso-agricola");
    expect(status).toBe(200);
    expect(dato(registros, "Plomo")?.limit).toBe("5,0 mg/L");
    expect(dato(registros, "Conductividad")?.limit).toBe("1.500 µS/cm");
    expect(dato(registros, "pH")?.limit).toMatch(/^4,5/);
    for (const retirado of ["Escherichia coli", "Huevos de Helmintos", "DBO5", "Sólidos Suspendidos Totales"]) {
      expect(dato(registros, retirado), retirado).toBeUndefined();
    }
    expect(String(dato(registros, "Razón de adsorción de sodio (RAS)")?.limit)).toMatch(/sin valor límite/);
  });

  it("uso pecuario: mercurio 0,01 y sin coliformes; recreación: oxígeno disuelto como % de saturación", async () => {
    const pecuario = await consultar("dominio=agua&pais=colombia&sector=uso-pecuario");
    expect(dato(pecuario.registros, "Mercurio")?.limit).toBe("0,01 mg/L");
    expect(dato(pecuario.registros, "Coliformes totales")).toBeUndefined();
    const recreacion = await consultar("dominio=agua&pais=colombia&sector=recreacion");
    expect(String(dato(recreacion.registros, "Oxígeno Disuelto")?.limit)).toMatch(/70 %/);
    expect(dato(recreacion.registros, "Coliformes totales")?.limit).toBe("1.000 NMP/100 ml");
  });

  it("uso agrícola: ya no lleva mercurio (no está en el art. 2.2.3.3.9.5)", async () => {
    const { registros } = await consultar("dominio=agua&pais=colombia&sector=uso-agricola");
    expect(dato(registros, "Mercurio")).toBeUndefined();
    expect(dato(registros, "Aluminio")?.limit).toBe("5,0 mg/L");
  });
});

describe("las dos copias de los datos normativos no pueden diverger", () => {
  const listar = (dir: string, base = dir): string[] =>
    readdirSync(dir).flatMap((nombre) => {
      const ruta = join(dir, nombre);
      return statSync(ruta).isDirectory() ? listar(ruta, base) : [ruta.slice(base.length + 1).split(sep).join("/")];
    });
  const normal = (ruta: string) => readFileSync(ruta, "utf8").replace(/\r\n/g, "\n");

  it("data/json (la que lee la API) y public/data (la que se sirve estática) tienen los mismos archivos e igual contenido", () => {
    const fuente = join(RAIZ_WEB, "data/json");
    const publica = join(RAIZ_WEB, "public/data");
    const enFuente = listar(fuente).sort();
    expect(enFuente.length).toBeGreaterThan(40);
    expect(listar(publica).sort()).toEqual(enFuente);
    const distintos = enFuente.filter((f) => normal(join(fuente, f)) !== normal(join(publica, f)));
    expect(distintos, `copias que difieren: ${distintos.join(", ")}`).toEqual([]);
  });
});
