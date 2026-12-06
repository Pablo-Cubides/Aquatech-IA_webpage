import { describe, expect, it } from "vitest";
import { renderSafeRichText } from "../safe-rich-text";

// Los artículos de la BD traen `### ` y `* ` como Markdown: antes salían como texto literal (SPEC-213, T023).
// Los fragmentos son del artículo de agentes y de la guía de implementación, tal como están guardados.
const AGENTS = [
  "### Fase 1: Cimientos de datos\nInventaria las fuentes y define quién puede ver qué.",
  "### Fase 2: Identidad y seguridad\nAsigna identidades digitales únicas a cada agente de software. Configura puertas de enlace de seguridad.",
  "* **Gestión Jurídica y Análisis de Documentos Legales:** Harvey automatiza la revisión de contratos.\n* **Automatización del Comercio B2B:** Agentic Commerce Protocol (ACP) y UCP.\n* **Finanzas:** conciliación diaria.",
  "Cierre del apartado con [una fuente](https://example.org/ref).",
].join("\n\n");

describe("renderSafeRichText: encabezados ### y viñetas", () => {
  const html = renderSafeRichText(AGENTS, "text-white");

  it("convierte cada `### ` en un <h3> y no deja `###` como texto", () => {
    expect(html.match(/<h3 /g)).toHaveLength(2);
    expect(html).toContain(">Fase 1: Cimientos de datos</h3>");
    expect(html).toContain(">Fase 2: Identidad y seguridad</h3>");
    expect(html).not.toContain("###");
  });

  it("el párrafo pegado al encabezado con un solo salto de línea queda separado de él", () => {
    expect(html).toMatch(/<\/h3>Asigna identidades digitales únicas/);
    expect(html).not.toMatch(/<\/h3><br>/);
    expect(html).not.toContain("Fase 2: Identidad y seguridad<br>");
  });

  it("agrupa las líneas `* ` consecutivas en un único <ul> con un <li> por viñeta y conserva la negrita", () => {
    expect(html.match(/<ul /g)).toHaveLength(1);
    expect(html.match(/<li>/g)).toHaveLength(3);
    expect(html).toContain('<strong class="text-white">Gestión Jurídica y Análisis de Documentos Legales:</strong> Harvey');
    expect(html).not.toMatch(/(^|>)\* /);
  });

  it("acepta también `- ` y no confunde `**negrita**` con una viñeta", () => {
    const dashes = renderSafeRichText("- uno\n- dos", "");
    expect(dashes).toMatch(/<ul [^>]*><li>uno<\/li><li>dos<\/li><\/ul>/);
    const bold = renderSafeRichText("**Importante** y nada más", "text-white");
    expect(bold).not.toContain("<ul");
    expect(bold).toContain('<strong class="text-white">Importante</strong>');
  });

  it("el título del encabezado usa el color de énfasis del portal que se le pasa", () => {
    expect(renderSafeRichText("### Título", "text-[#0D161C]")).toContain('text-[#0D161C]">Título</h3>');
  });

  it("mantiene la sanitización: HTML escapado y enlaces con lista blanca dentro de encabezados y viñetas", () => {
    const out = renderSafeRichText("### <script>alert(1)</script>\n\n* [x](javascript:alert(1)) y [ok](https://example.org)", "");
    expect(out).not.toContain("<script");
    expect(out).toContain("&lt;script&gt;");
    expect(out).not.toContain("javascript:");
    expect(out).toContain('href="https://example.org"');
  });

  it("`####` no se convierte (solo nivel 3) y el texto sin Markdown no cambia", () => {
    expect(renderSafeRichText("#### Menor", "")).not.toContain("<h3");
    expect(renderSafeRichText("Texto normal sin marcas.", "")).toBe("Texto normal sin marcas.");
  });
});

describe("renderSafeRichText: tablas en móvil", () => {
  const table = "| Modalidad | Costo |\n| --- | --- |\n| Modalidad piloto | Bajo |";
  const html = renderSafeRichText(table, "");

  it("las celdas no parten palabras por sílabas (overflow-wrap normal) aunque el contenedor use `anywhere`", () => {
    expect(html).toMatch(/<th class="[^"]*\[overflow-wrap:normal\]/);
    expect(html).toMatch(/<td class="[^"]*\[overflow-wrap:normal\]/);
  });

  it("con tres o más columnas añade la pista «Desliza →» solo para pantallas estrechas; con dos no", () => {
    const wide = renderSafeRichText("| A | B | C |\n| --- | --- | --- |\n| 1 | 2 | 3 |", "");
    expect(wide).toContain("Desliza → para ver más columnas");
    expect(wide).toMatch(/<p aria-hidden="true"[^>]*md:hidden/);
    expect(renderSafeRichText("| A | B |\n| --- | --- |\n| 1 | 2 |", "")).not.toContain("Desliza");
  });

  it("el texto del <th> es claro sobre su fondo oscuro, sin heredar el gris de la prosa", () => {
    expect(html).toMatch(/<th class="[^"]*bg-slate-800[^"]*text-slate-100/);
  });
});
