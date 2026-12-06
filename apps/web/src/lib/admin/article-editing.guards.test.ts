import { describe, expect, it } from "vitest";
import type { ArticleReviewChange } from "./article-review-guides";
import { ARTICLE_REVIEW_GUIDES } from "./article-review-guides";
import { acceptAllReviewProposals, describeGuideState, findArticleReviewCandidates, findCollateralLoss, summarizeChanges } from "./article-editing";

// Salvaguardas añadidas tras el incidente del 5-dic-2026 (SPEC-213, T021): coincidencia por palabra completa, encabezados y
// etiquetas en negrita fuera de la «oración», «ya aplicada» solo si el original desapareció y red de seguridad de «Aceptar todas».

const proposal = (id: string, matchTerms: string[], proposedText: string, extra: Partial<ArticleReviewChange> = {}): ArticleReviewChange => ({
  id, label: id, slug: "x", field: "content", location: "intro.x", intent: "replace", proposedText, sourceUrls: [], rationale: "", status: "ready_to_bind", matchTerms, ...extra,
});
const article = (introduction: string) => ({ title: "T", excerpt: "E", content: { introduction, sections: [] as unknown[] } });
const intro = (value: { content: unknown }) => (value.content as { introduction: string }).introduction;

describe("coincidencia por palabra completa", () => {
  it("«acciones» no coincide dentro de «transacciones»", () => {
    const record = article("Las transacciones del ACP/UCP se firman con tokens.");
    const search = findArticleReviewCandidates(record, proposal("cue", ["acciones"], "Texto nuevo."));
    expect(search.candidates).toHaveLength(0);
    expect(search.status).toBe("missing");
  });

  it("«acciones» sí coincide como palabra suelta", () => {
    const record = article("Glean reportó 100 millones de acciones en su producto.");
    const search = findArticleReviewCandidates(record, proposal("cue", ["acciones"], "Texto nuevo."));
    expect(search.candidates).toHaveLength(1);
  });

  it("con dos o más indicios, uno solo no basta", () => {
    const record = article("El protocolo MCP se describe en otro artículo.");
    const search = findArticleReviewCandidates(record, proposal("two", ["MCP", "97 millones"], "Texto nuevo."));
    expect(search.candidates).toHaveLength(0);
  });
});

describe("encabezados y etiquetas nunca forman parte de lo que se reemplaza", () => {
  it("un encabezado pegado a su párrafo con un solo salto de línea se conserva", () => {
    const record = article("### Fase 2: Gobernanza\nEl protocolo MCP reduce la gobernanza a una lista de verificación.\n\n### Fase 3: Escala\nTexto de la fase tres.");
    const outcome = acceptAllReviewProposals(record, record, [proposal("mcp", ["MCP", "protocolo"], "El protocolo MCP exige gobernanza explícita.")]);
    const after = intro(outcome.value);
    expect(after).toContain("### Fase 2: Gobernanza");
    expect(after).toContain("### Fase 3: Escala");
    expect(after).toContain("El protocolo MCP exige gobernanza explícita.");
    expect(after).not.toContain("reduce la gobernanza a una lista");
  });

  it("la etiqueta en negrita al inicio de una viñeta se conserva al reemplazar su oración", () => {
    const record = article("- **Gestión Jurídica:** Harvey reportó un ahorro del 50% en revisión.\n- **Finanzas:** Otro texto intacto.");
    const outcome = acceptAllReviewProposals(record, record, [proposal("harvey", ["Harvey", "ahorro"], "Harvey reporta un ahorro menor en revisión.")]);
    const after = intro(outcome.value);
    expect(after).toContain("- **Gestión Jurídica:** Harvey reporta un ahorro menor en revisión.");
    expect(after).toContain("- **Finanzas:** Otro texto intacto.");
  });
});

describe("«ya aplicada» exige que el fragmento original haya desaparecido", () => {
  it("el texto propuesto en otra parte no marca como aplicada una propuesta cuyo original sigue ahí", () => {
    const record = article("Glean reportó 100 millones de acciones.\n\nGlean ahora reporta 80 millones de acciones.");
    const state = describeGuideState(record, [proposal("glean", ["Glean", "100 millones"], "Glean ahora reporta 80 millones de acciones.")]);
    expect(state.already.map((item) => item.id)).not.toContain("glean");
  });

  it("sí lo está cuando el original ya no existe y el texto propuesto está en su lugar", () => {
    const record = article("Glean ahora reporta 80 millones de acciones.");
    const state = describeGuideState(record, [proposal("glean", ["Glean", "100 millones"], "Glean ahora reporta 80 millones de acciones.")]);
    expect(state.already.map((item) => item.id)).toContain("glean");
  });
});

describe("red de seguridad de «Aceptar todas»", () => {
  it("findCollateralLoss devuelve un encabezado desaparecido que ningún fragmento enlazado cubre", () => {
    const before = { introduction: "### Fase 2: Piloto\nTexto uno.\n\nTexto dos." };
    const after = { introduction: "Texto uno.\n\nTexto dos." };
    expect(findCollateralLoss(before, after, [])).toContain("### Fase 2: Piloto");
  });

  it("no cuenta como pérdida lo que está dentro de un fragmento enlazado", () => {
    const before = { introduction: "Glean reportó 100 millones de acciones.\n\nTexto dos." };
    const after = { introduction: "Glean reporta 80 millones.\n\nTexto dos." };
    expect(findCollateralLoss(before, after, ["Glean reportó 100 millones de acciones."])).toEqual([]);
  });

  it("no se pierde nada cuando el texto no cambia", () => {
    const same = { introduction: "### A\nTexto.\n\n- **Etiqueta:** viñeta." };
    expect(findCollateralLoss(same, structuredClone(same), [])).toEqual([]);
  });
});

describe("guía retirada", () => {
  it("la guía de agentes está retirada y explica por qué", () => {
    const agents = ARTICLE_REVIEW_GUIDES.find((guide) => guide.slug === "agentes-de-inteligencia-artificial-para-negocios");
    expect(agents?.retired).toMatch(/Aceptar todas/);
  });
});

describe("evidencia de «ya aplicada» y resumen de cambios (T022)", () => {
  it("una propuesta ya aplicada trae el fragmento del artículo que lo demuestra", () => {
    const record = article("Glean ahora reporta 80 millones de acciones.");
    const state = describeGuideState(record, [proposal("glean", ["Glean", "100 millones"], "Glean ahora reporta 80 millones de acciones.")]);
    expect(state.already[0].evidence).toContain("Glean ahora reporta 80 millones de acciones.");
  });

  it("un retiro sin zona ni cifra ya no cuenta como aplicado si algo aún lleva los indicios", () => {
    const record = article("Oxfam y Querétaro siguen citados en otra frase.");
    const state = describeGuideState(record, [proposal("drop", ["Oxfam", "Querétaro"], "", { intent: "remove", location: "section.cooling", proposedText: undefined })]);
    expect(state.already.map((item) => item.id)).not.toContain("drop");
  });

  it("summarizeChanges cuenta frases cambiadas, borradas netas, palabras y párrafos", () => {
    const before = { introduction: "Uno dos tres. Cuatro cinco.\n\nSeis siete ocho nueve." };
    const replaced = summarizeChanges(before, { introduction: "Uno dos tres. Cuatro cinco seis.\n\nSeis siete ocho nueve." });
    expect(replaced.changedSentences).toBe(1);
    expect(replaced.deletedSentences).toBe(0);
    const removed = summarizeChanges(before, { introduction: "Uno dos tres. Cuatro cinco." });
    expect(removed.deletedSentences).toBe(1);
    expect(removed.deletedWords).toBe(4);
    expect(removed.paragraphDeleted).toBe(true);
    expect(removed.deletedPercent).toBeGreaterThan(5);
  });
});
