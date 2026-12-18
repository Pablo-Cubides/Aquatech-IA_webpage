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

type Registro = { parameter: string; limit: string | number; unit?: string; notes?: string | string[] };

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

  it("uso agrícola: mediciones exigidas sin límite, distintas de las reglas de reúso", async () => {
    const { registros } = await consultar("dominio=agua&pais=colombia&sector=uso-agricola");
    expect(dato(registros, "Mercurio")).toBeUndefined();
    expect(dato(registros, "Aluminio")?.limit).toBe("5,0 mg/L");
    for (const nombre of ["Conductividad", "Razón de adsorción de sodio (RAS)", "Porcentaje de sodio posible", "Salinidad efectiva", "Salinidad potencial", "Carbonato de sodio residual", "Radionucleidos"]) {
      expect(dato(registros, nombre)?.limit, nombre).toBe("Medición exigida, sin valor límite");
    }
    const reuso = await consultar("dominio=agua&pais=colombia&sector=reuso-agricola");
    expect(dato(reuso.registros, "Conductividad")?.limit).toBe("1.500 µS/cm");
    expect(dato(reuso.registros, "Radionucleidos")?.limit).toBe("Solo si el agua proviene de procesos con materiales radiactivos");
  });

  it("contacto secundario: cuatro criterios y condiciones cualitativas, sin contaminar uso pecuario", async () => {
    const { status, registros, texto } = await consultar("dominio=agua&pais=colombia&sector=recreacion-contacto-secundario");
    expect(status).toBe(200);
    const esperados: Array<[string, string]> = [
      ["Coliformes totales", "5.000"],
      ["Oxígeno Disuelto", "70 % de la concentración de saturación"],
      ["pH", "5,0 - 9,0 unidades"],
      ["Tensoactivos (sustancias activas al azul de metileno)", "0,5 mg/L"],
      ["Grasas y aceites flotantes", "No se acepta película visible (art. 2.2.3.3.9.7, parágrafo 1)"],
      ["Material flotante de actividad humana", "No se acepta (art. 2.2.3.3.9.7, parágrafo 1)"],
      ["Sustancias tóxicas o irritantes", "No se aceptan (art. 2.2.3.3.9.7, parágrafo 1)"],
      ["Nitrógeno y fósforo", "En proporción que no cause eutrofización (art. 2.2.3.3.9.7, parágrafo 2)"],
    ];
    expect(registros).toHaveLength(esperados.length);
    for (const [nombre, limite] of esperados) expect(dato(registros, nombre)?.limit, nombre).toBe(limite);
    expect(dato(registros, "Coliformes totales")?.unit).toBe("NMP/100 ml");
    expect(texto).toContain("2.2.3.3.9.8");
    expect(texto).toContain("norma.php?i=78153");
    const pecuario = await consultar("dominio=agua&pais=colombia&sector=uso-pecuario");
    expect(dato(pecuario.registros, "Coliformes totales")).toBeUndefined();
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

// A5 (plan de cierre 2026): `pais` y `sector` vienen del visitante. Entradas de ataque FICTICIAS: ninguna debe leer fuera de
// data/json ni llenar la caché; los países y sectores reales siguen funcionando.
describe("/api/normas y /api/sectores: validación de pais y sector (A5)", () => {
  const ataques = [
    "../../package",
    "..%2f..%2fpackage",
    "..\\..\\package",
    "colombia/../peru",
    "colombia.json",
    "colombia%00",
    "/etc/passwd",
    "C:\\Windows\\win",
    "co lombia",
    "a".repeat(200),
  ];

  it.each(ataques)("normas: pais=%j se rechaza con 400 sin leer archivos", async (pais) => {
    const res = await GET(new Request(`http://localhost/api/normas?dominio=agua&pais=${encodeURIComponent(pais)}`));
    expect(res.status).toBe(400);
    expect(JSON.stringify(await res.json())).not.toMatch(/root:|parameters|sectors/);
  });

  it.each(ataques)("sectores: pais=%j se rechaza con 400", async (pais) => {
    const { GET: getSectores } = await import("../sectores/route");
    const res = await getSectores(new Request(`http://localhost/api/sectores?dominio=agua&pais=${encodeURIComponent(pais)}`));
    expect(res.status).toBe(400);
  });

  it("un país con forma válida pero que no existe da 404, y uno real da 200 (mayúsculas incluidas)", async () => {
    const { GET: getSectores } = await import("../sectores/route");
    expect((await GET(new Request("http://localhost/api/normas?dominio=agua&pais=narnia"))).status).toBe(404);
    expect((await getSectores(new Request("http://localhost/api/sectores?dominio=agua&pais=narnia"))).status).toBe(404);
    expect((await GET(new Request("http://localhost/api/normas?dominio=agua&pais=Colombia"))).status).toBe(200);
    const sectores = await getSectores(new Request("http://localhost/api/sectores?dominio=agua&pais=colombia"));
    expect(sectores.status).toBe(200);
    expect((await sectores.json()).total).toBeGreaterThan(0);
    expect((await GET(new Request("http://localhost/api/normas?dominio=agua&pais=estados-unidos"))).status).toBe(200);
  });

  it("un sector con caracteres raros o demasiado largo da 400; uno inexistente de forma válida da 404", async () => {
    for (const sector of ["../x", "a b", "<script>", "x".repeat(200), "%00"]) {
      const res = await GET(new Request(`http://localhost/api/normas?dominio=agua&pais=colombia&sector=${encodeURIComponent(sector)}`));
      expect(res.status, sector).toBe(400);
    }
    const res = await GET(new Request("http://localhost/api/normas?dominio=agua&pais=colombia&sector=no-existe-este-sector"));
    expect(res.status).toBe(404);
  });

  it("un dominio inválido sigue dando 400", async () => {
    expect((await GET(new Request("http://localhost/api/normas?dominio=../data&pais=colombia"))).status).toBe(400);
  });
});
