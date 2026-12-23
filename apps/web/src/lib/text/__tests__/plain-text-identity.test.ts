/**
 * VIS-007: `toPlainText` con la opción `keepLinks` apagada produce EXACTAMENTE la misma salida que antes.
 *
 * Esta prueba congela la salida de la función SIN `keepLinks` sobre todos los textos de los artículos de código
 * y de `guidesData`, en sus cuatro modos, más un corpus sintético con enlaces seguros e inseguros.
 *
 * HASH CALCULADO ANTES DE TOCAR `plain-text.ts`, sobre el commit de `main` 731f06d6bb39 (merge del PR #16, CONT-010).
 * Si cambia el CONTENIDO de un artículo o de una guía, el hash cambia sin que la función haya cambiado: en ese caso
 * se recalcula con `git stash` del cambio de `plain-text.ts` (o comprobando que la salida de la función sigue siendo la
 * de este commit) y se anota aquí el nuevo commit. Para recalcular: ejecutar esta prueba, copiar el hash que imprime
 * el fallo y actualizar la constante, dejando constancia del commit.
 * Recalculado el 2026-11-21 por cambio de CONTENIDO (CONT-011: articulo de riego reescrito), sobre main f1dec7c; plain-text.ts sin cambios.
 * Recalculado el 2026-11-29 por cambio de CONTENIDO (ING-003: la guia del DWQI deja de atribuir a la OMS valores que la OMS no fija),
 * sobre ddd98a8; comprobado que el unico cambio del corpus es esa entrada de guidesData y que plain-text.ts no se toco.
 * Recalculado el 2026-11-30 sobre la base 8fe58c9: correcciones editoriales DWQI y atribución MEGIA;
 * se revisaron ambas diferencias y se comprobó que el resto del corpus y plain-text.ts no cambiaron desde ddd98a8.
 * Recalculado el 2026-12-06 por cambio de CONTENIDO (SPEC-214: 14 artículos migrados de PostgreSQL entran en el registro de código);
 * plain-text.ts sin cambios: lo único que cambia es que el corpus de artículos de código tiene 14 artículos más.
 * Recalculado el 2026-12-18 por cambio de CONTENIDO (A3, RIG-013: la guía de Conesa corrige la fórmula y los umbrales), sobre main 212164f más 58;
 * comprobado que el único cambio del corpus es esa entrada de guidesData y que plain-text.ts no se tocó.
 * Recalculado el 2026-12-06 por cambio de CONTENIDO (RIGOR-004 / RED-003: correcciones en 4 artículos: aguas residuales,
 * guía de implementación, agentes para negocios y consumo de agua); sobre main d1442c8; plain-text.ts sin cambios.
 * Recalculado el 2026-12-06 por cambio de CONTENIDO (RIG-005 / RED-004: 6 retoques en aguas residuales y en la guía de
 * implementación), sobre main 666df28; plain-text.ts sin cambios.
 * Recalculado el 2026-12-07 por cambio de CONTENIDO (RED-005 / SPEC-214: tercera etiqueta en 12 artículos migrados y
 * `references` en 7 de los 14 tras la ronda de RIG-007), sobre main c72499d; plain-text.ts sin cambios.
 * Recalculado el 2026-12-07 por cambio de CONTENIDO (RED-006 / SPEC-214: título, descripción, respuesta corta en litros
 * con cifras de proveedores, primera pregunta frecuente y 3 referencias nuevas en el artículo de consumo de agua), sobre
 * main 9f43d1d; plain-text.ts sin cambios.
 * Recalculado el 2026-12-07 por cambio de CONTENIDO (RED-006 ronda 2 / RIG-010: cifras por día y año rotuladas como
 * globales, Altman y Mistral atribuidos, 519 ml fuera del cuerpo, enlaces canónicos y Microsoft en `references`);
 * plain-text.ts sin cambios.
 * Recalculado el 2026-12-07 por cambio de CONTENIDO (RED-007 / SPEC-214: título del artículo de consumo de agua acortado
 * a 58 caracteres para que el `<title>` lo conserve entero), sobre main 87a6f5c; plain-text.ts sin cambios.
 * Recalculado el 2026-12-16 por cambio de CONTENIDO (RED-008 / SPEC-214: sección con las cifras de OpenAI de diciembre de
 * 2026, sección sobre el agua por imagen, 3 preguntas frecuentes, descripción y 3 referencias nuevas en el artículo de
 * consumo de agua), sobre main 5d07145; plain-text.ts sin cambios.
 * Recalculado el 2026-12-16 por cambio de CONTENIDO (RED-008, segundo commit: sin pregunta frecuente duplicada; «¿Por qué
 * la inteligencia artificial necesita agua?» pasa a «¿Por qué la IA usa agua?»); plain-text.ts sin cambios.
 * Recalculado el 2026-12-16 por cambio de CONTENIDO (RED-008 ronda 2 / RIG-012: sin «muy sesgada» atribuida a OpenAI, frase
 * de agua indirecta en «¿Por qué la IA usa agua?»); plain-text.ts sin cambios.
 * Recalculado el 2026-12-18 por cambio de CONTENIDO (RED-010 / SPEC-214 / RIG-014 y RIG-015: dos artículos que seguían solo en la
 * base de datos, el de cierre de año y el de residuos de fin de año, entran en el registro de código con sus correcciones),
 * sobre main 212164f; plain-text.ts sin cambios.
 * Recalculado el 2026-12-18 por cambio de CONTENIDO (RED-009 / B2: la guía de «Modelos en tendencia» deja de describir Mann-Kendall y
 * pasa a describir la herramienta de Hugging Face, con RIG-014 §1), sobre main 02ea988; plain-text.ts sin cambios.
 * Recalculado el 2026-12-18 por cambio de CONTENIDO (RED-009 / B2, ronda 2 / RIG-017: caché, puntaje de tendencia solo en la vista
 * semanal y nombres de las categorías en la guía de «Modelos en tendencia»); plain-text.ts sin cambios.
 * Recalculado el 2026-12-18 por cambio de CONTENIDO (RED-011 / SPEC-216: el artículo de la calculadora del IRCA pasa a los seis
 * básicos, «Sin IRCA ordinario» y la cobertura de WQI/DWQI, con los textos de RIG-013 §1.4), sobre main 02ea988; plain-text.ts sin cambios.
 * Recalculado el 2026-12-18 por cambio de CONTENIDO (RED-011 ronda 2 / RIG-018: nota de vigencia, cuadro de niveles según el Cuadro 7,
 * acciones rotuladas como recomendaciones, sin frecuencias de muestreo por población y nombre oficial del IRCA); plain-text.ts sin cambios.
 * Recalculado el 2026-12-18 por cambio de CONTENIDO (RED-011 ronda 3: el artículo del IRCA menciona la entrada .xlsx de la calculadora,
 * PR 61), sobre main ee78c79; plain-text.ts sin cambios.
 * Recalculado el 2026-12-18 tras fusionar main (8f439e4, con la guía de Modelos en tendencia de la PR 62) en la rama del IRCA: suma de ambos
 * cambios de contenido; plain-text.ts sin cambios.
 * Recalculado el 2026-12-22 por cambio de CONTENIDO (RED-014 / SPEC-214: respuesta corta, diferencia entre Leopold y Conesa y enlaces en el artículo de
 * matrices EIA; respuesta corta, preguntas frecuentes y enlaces en el de modelos de lenguaje), sobre main f7c6bba; plain-text.ts sin cambios.
 * Recalculado el 2026-12-22 (RED-014 partes 3 y 4 / RIG-035: el artículo de software de gestión ambiental se une en el de gestión ambiental empresarial, con
 * correcciones de la ANLA y fuentes; tres enlaces al origen cambian de destino; doble contaminante en el plan de contingencia); plain-text.ts sin cambios.
 * Recalculado el 2026-12-22 (RED-014 punto 4 / RIG-035 2b: Enterprise «según estimaciones de terceros» en ChatGPT, Gemini y Claude para empresas;
 * sin las cifras sin fuente del estudio de Halloween); plain-text.ts sin cambios.
 * Recalculado el 2026-12-22 (RIG-036: IDW atribuido solo al caso del río Pamplonita, sin «El Niño», enlace de la fuente corregido; Halloween sin la
 * atribución a un estudio sin fuente); plain-text.ts sin cambios.
 * Recalculado el 2026-12-22 (RIG-037: plan de contingencia, «reducciones de agua fresca con cada combinación»); plain-text.ts sin cambios.
 * Recalculado el 2026-12-22 (ING-H1 / PR 2: se retira software-gestion-ambiental-agua, unido en gestion-ambiental-empresarial-colombia; el corpus
 * pierde ese artículo y nada más), sobre main f98a8a8; plain-text.ts sin cambios.
 * Recalculado el 2026-12-23 (RED-015 / RIG-040: cuatro datos corregidos en gestion-ambiental-empresarial-colombia y desafio-agua-america-latina-rural-estadisticas;
 * la serie ANLA 2012-2018 se sustituye por las cifras de los informes de gestión 2018 y 2023); plain-text.ts sin cambios.
 * Recalculado el 2026-12-23 (RIG-041: la cita del informe ANLA 2018 pasa de «pág. 63» a «págs. 63–64»); plain-text.ts sin cambios.
 */
import { createHash } from "node:crypto";
import { describe, expect, it } from "vitest";
import { getStaticArticles } from "@/lib/blog-articles";
import { guidesData } from "@/lib/guides-data";
import { toPlainText, type PlainTextOptions } from "../plain-text";

const EXPECTED_SHA256 = "199c35ad3b6a183ab099da4ef499dc4d5e4d4ed93bebc9774cfa7af14910e813";

const MODES: PlainTextOptions[] = [{}, { multiline: true }, { keepHeadings: true }, { multiline: true, keepHeadings: true }];

function collectStrings(value: unknown, out: string[]): void {
  if (typeof value === "string") out.push(value);
  else if (Array.isArray(value)) for (const item of value) collectStrings(item, out);
  else if (value && typeof value === "object") for (const item of Object.values(value)) collectStrings(item, out);
}

/** Enlaces seguros e inseguros, entidades y casos límite que `keepLinks` va a tocar. */
const SYNTHETIC = [
  "Mira [la norma](https://example.org/norma) y [otra](/ia/blog/x) y [ancla](#id) y [rel](ruta/x).",
  "[correo](mailto:a@b.co) [js](javascript:alert(1)) [data](data:text/html,x) [vb](vbscript:x) [file](file:///etc/passwd)",
  "[ent](&#106;avascript:alert(1)) [hex](&#x6a;avascript:alert(1)) [tab](java&#9;script:alert(1)) [mayus](JaVaScRiPt:1)",
  "[paren](https://example.org/a_(b)) [espacio](https://example.org/a b) [lt](https://example.org/<x>) [amp](https://example.org/?a=1&amp;b=2)",
  "![imagen](https://example.org/i.png) y ![otra](/img/o.png) con **negrita** y *cursiva* y `codigo`.",
  "[multi\nlinea](https://example.org/m) [vacio]() [sin cierre](https://example.org/x",
  "<p>HTML con <a href=\"https://example.org/h\">enlace html</a> y &nbsp; entidades &amp; mas</p>",
  "## Titulo\n\n- uno [a](https://example.org/1)\n- dos\n\n| a | b |\n|---|---|\n| [c](/d) | e |",
];

describe("toPlainText sin keepLinks: salida congelada", () => {
  it("coincide con el hash fijado sobre todos los artículos de código, guidesData y el corpus sintético", () => {
    const inputs: string[] = [];
    for (const portal of ["ia", "ambiental"] as const) collectStrings(getStaticArticles(portal), inputs);
    collectStrings(guidesData, inputs);
    inputs.push(...SYNTHETIC);

    const hash = createHash("sha256");
    let count = 0;
    for (const input of inputs) {
      for (const mode of MODES) {
        const output = toPlainText(input, mode);
        hash.update(`${output.length}:${output}\u0000`);
        count += 1;
      }
    }
    const digest = hash.digest("hex");
    // Un mínimo de entradas para que la prueba no se vacíe sin que nadie lo note.
    expect(inputs.length).toBeGreaterThan(500);
    expect(count).toBe(inputs.length * MODES.length);
    expect(digest).toBe(EXPECTED_SHA256);
  });
});
