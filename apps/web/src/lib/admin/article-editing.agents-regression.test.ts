import { describe, expect, it } from "vitest";
import { acceptAllReviewProposals, describeGuideState } from "./article-editing";
import { AGENTS_ARTICLE_2026_12_05, AGENTS_ARTICLE_MARKDOWN_2026_12_05 } from "./__fixtures__/agents-article-2026-12-05";
import { AGENTS_PROPOSALS_2026_12_05 } from "./__fixtures__/agents-proposals-2026-12-05";

// Regresión del 5-dic-2026 (SPEC-213, T012/T013): «Aceptar todas y guardar» sobre el artículo de agentes borró «Fase 2» y
// «Fase 3», la viñeta ACP/UCP y las etiquetas en negrita de Harvey y PwC, y dejó sin corregir las cuatro afirmaciones.
// Se ejecuta el motor con el texto original y las 10 propuestas tal como estaban.

type Article = { title: string; excerpt: string; content: unknown };
const sectionsArticle = (): Article => ({ title: "Agentes", excerpt: "Resumen", content: structuredClone(AGENTS_ARTICLE_2026_12_05) });
const markdownArticle = (): Article => ({ title: "Agentes", excerpt: "Resumen", content: AGENTS_ARTICLE_MARKDOWN_2026_12_05 });

function strings(value: unknown, out: string[] = []): string[] {
  if (typeof value === "string") out.push(value);
  else if (Array.isArray(value)) value.forEach((item) => strings(item, out));
  else if (value && typeof value === "object") Object.values(value).forEach((item) => strings(item, out));
  return out;
}
const fullText = (article: Article) => strings(article.content).join("\n\n");
const headingLines = (text: string) => text.split("\n").filter((line) => /^#{1,6}\s/.test(line.trim())).map((line) => line.trim());
const boldLabels = (text: string) => [...text.matchAll(/^\s*(?:[-*+]|\d+[.)])\s+(\*\*[^*\n]+\*\*)/gm)].map((match) => match[1]);

const FORMS: Array<[string, () => Article]> = [["secciones", sectionsArticle], ["un solo documento Markdown", markdownArticle]];

describe.each(FORMS)("«Aceptar todas» sobre el artículo de agentes original (%s)", (_name, build) => {
  it("conserva Fase 1–5, la viñeta ACP/UCP y las etiquetas en negrita", () => {
    const original = build();
    const { value } = acceptAllReviewProposals(original, original, AGENTS_PROPOSALS_2026_12_05);
    const text = fullText(value);
    for (let phase = 1; phase <= 5; phase += 1) expect(text, `Fase ${phase}`).toMatch(new RegExp(`### Fase ${phase}: `));
    expect(text).toContain("Asigna identidades digitales únicas a cada agente de software");
    expect(text).toContain("Configura puertas de enlace de seguridad");
    expect(text).toContain("Automatización del Comercio B2B e Interacciones Comerciales");
    expect(text).toContain("Agentic Commerce Protocol (ACP)");
    expect(text).toContain("**Gestión Jurídica y Análisis de Documentos Legales:**");
    expect(text).toContain("**Falta de Alineación entre Eficiencia Laboral e Impacto Financiero:**");
  });

  it("no pierde ningún encabezado ni ninguna etiqueta en negrita de viñeta", () => {
    const original = build();
    const { value } = acceptAllReviewProposals(original, original, AGENTS_PROPOSALS_2026_12_05);
    const before = fullText(original);
    const after = fullText(value);
    expect(headingLines(after)).toEqual(headingLines(before));
    expect(boldLabels(after)).toEqual(boldLabels(before));
  });

  it("no cuenta como «ya aplicada» una propuesta cuyo fragmento original sigue en el artículo", () => {
    const original = build();
    const state = describeGuideState(original, AGENTS_PROPOSALS_2026_12_05);
    const already = state.already.map((item) => item.id);
    for (const id of ["agents-mcp", "agents-deloitte", "agents-glean", "agents-mckinsey-scale", "agents-mckinsey-roi"]) {
      expect(already, id).not.toContain(id);
    }
  });
});
