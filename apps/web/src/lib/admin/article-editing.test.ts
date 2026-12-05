import { describe, expect, it } from "vitest";
import { ARTICLE_REVIEW_GUIDES } from "./article-review-guides";
import { applyArticleReviewProposal, buildArticleEditPatch, findArticleReviewCandidates, replaceUniqueText } from "./article-editing";

function getChange(slug: string, id: string) {
  const proposal = ARTICLE_REVIEW_GUIDES.find((guide) => guide.slug === slug)?.changes.find((change) => change.id === id);
  if (!proposal) throw new Error(`Missing editorial proposal ${slug}/${id}`);
  return proposal;
}

describe("article admin editing helpers", () => {
  it("builds a PATCH containing only changed supported fields", () => {
    const original = { title: "Antes", excerpt: "Extracto original", content: { introduction: "Intro" }, references: [{ title: "Fuente", url: "https://example.com", source: "Ejemplo" }] };
    const edited = { ...original, title: "Después", content: { introduction: "Corregido" }, slug: "no-se-acepta" as never };
    expect(buildArticleEditPatch(original, edited)).toEqual({ title: "Después", content: { introduction: "Corregido" } });
  });

  it("binds one original-record candidate and preserves surrounding text and nested siblings", () => {
    const article = {
      title: "Título", excerpt: "Extracto",
      content: { introduction: "Inicio", sections: [{ id: "norma", title: "Reúso y normativa", content: "Definición (que actualizó y complementó la Resolución 1207 de 2014). Más texto en **Markdown**.", image: "/foto.png", callout: { type: "info", title: "Nota", content: "Intacta" } }] },
    };
    const proposal = getChange("tratamiento-de-aguas-residuales-industriales-en-colombia", "wastewater-res-1256");
    const search = findArticleReviewCandidates(article, proposal);
    expect(search.status).toBe("unique");
    expect(search.candidates[0].text).toBe("(que actualizó y complementó la Resolución 1207 de 2014)");
    const result = applyArticleReviewProposal(article, proposal, search.candidates[0]);
    expect(result).toMatchObject({ ok: true });
    if (!result.ok) return;
    expect(result.value.content.sections[0].content).toContain("Definición (que derogó la Resolución 1207 de 2014");
    expect(result.value.content.sections[0].content).toContain("Más texto en **Markdown**.");
    expect(result.value.content.sections[0].callout).toEqual(article.content.sections[0].callout);
    expect(article.content.sections[0].content).toContain("actualizó y complementó");
  });

  it("returns visible original candidates for ambiguity and applies only the selected one", () => {
    const article = { title: "Título", excerpt: "Extracto", content: { sections: [{ title: "Caso de uso", content: "Glean reportó 100 millones de acciones en su producto." }, { title: "Integraciones", content: "Glean conectaba más de 100 millones de acciones." }] } };
    const proposal = getChange("agentes-de-inteligencia-artificial-para-negocios", "agents-glean");
    const search = findArticleReviewCandidates(article, proposal);
    expect(search.status).toBe("ambiguous");
    expect(search.candidates.map((candidate) => candidate.text)).toEqual([
      "Glean reportó 100 millones de acciones en su producto.",
      "Glean conectaba más de 100 millones de acciones.",
    ]);
    const result = applyArticleReviewProposal(article, proposal, search.candidates[1]);
    expect(result).toMatchObject({ ok: true });
    if (!result.ok) return;
    expect(result.value.content.sections[0].content).toBe(article.content.sections[0].content);
    expect(result.value.content.sections[1].content).toBe("Herramientas como Glean conectan repositorios documentales y ayudan a localizar información crítica.");
  });

  it("reports missing candidates without mutating the loaded original", () => {
    const article = { title: "Título", excerpt: "Extracto", content: { introduction: "Sin fragmentos objetivos", sections: [] } };
    const proposal = getChange("agentes-de-inteligencia-artificial-para-negocios", "agents-glean");
    const search = findArticleReviewCandidates(article, proposal);
    expect(search).toEqual({ status: "missing", candidates: [] });
    expect(article.content.introduction).toBe("Sin fragmentos objetivos");
  });

  it("resolves a Markdown section from the loaded document and preserves other blocks", () => {
    const article = { title: "Agentes", excerpt: "Resumen", content: "# Agentes\n\n## Arquitectura de agentes\n\nEl MCP tiene más de 97 millones de descargas globales.\n\n## Casos de uso\n\nTexto que debe permanecer." };
    const proposal = getChange("agentes-de-inteligencia-artificial-para-negocios", "agents-mcp");
    const search = findArticleReviewCandidates(article, proposal);
    expect(search.status).toBe("unique");
    const result = applyArticleReviewProposal(article, proposal, search.candidates[0]);
    expect(result).toMatchObject({ ok: true });
    if (!result.ok) return;
    expect(result.value.content).toContain("## Arquitectura de agentes");
    expect(result.value.content).toContain("## Casos de uso\n\nTexto que debe permanecer.");
    expect(result.value.content).toContain("Agentic AI Foundation");
    expect(article.content).toContain("descargas globales");
  });

  it("shows and removes the complete selected fragment only", () => {
    const article = { title: "Agua", excerpt: "Resumen", content: { sections: [{ id: "footprint", title: "Huella de agua", content: "Este centro consume 5 millones de galones por día.\n\nLa explicación posterior permanece." }] } };
    const proposal = getChange("consumo-de-agua-de-la-inteligencia-artificial", "water-data-center");
    const search = findArticleReviewCandidates(article, proposal);
    expect(search.status).toBe("unique");
    expect(search.candidates[0].text).toBe("Este centro consume 5 millones de galones por día.");
    const result = applyArticleReviewProposal(article, proposal, search.candidates[0]);
    expect(result).toMatchObject({ ok: true });
    if (!result.ok) return;
    expect(result.value.content.sections[0].content).toContain("La explicación posterior permanece.");
    expect(result.value.content.sections[0].content).not.toContain("5 millones de galones");
  });

  it("keeps intro, FAQ, and unrelated sections in disjoint scopes", () => {
    const article = {
      title: "Agentes",
      excerpt: "Resumen",
      content: {
        introduction: "Gartner pronosticó un 40 % para 2026 en la introducción.",
        faqs: [{ question: "¿Qué predice la empresa?", answer: "Gartner prevé un 40 % para 2026 en la FAQ." }],
        sections: [{ id: "casos", title: "Casos de uso", content: "Gartner pronosticó un 40 % para 2026 en otra sección." }],
      },
    };
    const introProposal = getChange("agentes-de-inteligencia-artificial-para-negocios", "agents-gartner");
    const introSearch = findArticleReviewCandidates(article, introProposal);
    expect(introSearch.status).toBe("unique");
    expect(introSearch.candidates[0].path).toBe("introduction");

    const faqSearch = findArticleReviewCandidates(article, { ...introProposal, location: "faq.gartner_forecast" });
    expect(faqSearch.status).toBe("unique");
    expect(faqSearch.candidates[0].path).toBe("faqs[0].answer");

    const emptyIntro = findArticleReviewCandidates({
      ...article,
      content: { ...article.content, introduction: "Introducción sin estadísticas." },
    }, introProposal);
    expect(emptyIntro).toEqual({ status: "missing", candidates: [] });
  });

  it("removes only target sentences and keeps mixed-paragraph Markdown and later proposals intact", () => {
    const article = {
      title: "Agua",
      excerpt: "Resumen",
      content: {
        sections: [{
          id: "footprint",
          title: "Huella de agua",
          content: "**Contexto válido** con [fuente](https://example.org/ref). El centro consume 5 millones de galones al día. La fabricación usa 100 litros de agua ultrapura. Esta otra explicación conserva `código`.",
        }],
      },
    };
    const dataCenterProposal = getChange("consumo-de-agua-de-la-inteligencia-artificial", "water-data-center");
    const chipsProposal = getChange("consumo-de-agua-de-la-inteligencia-artificial", "water-chips");
    const dataCenterSearch = findArticleReviewCandidates(article, dataCenterProposal);
    const chipsSearch = findArticleReviewCandidates(article, chipsProposal);
    expect(dataCenterSearch.candidates.map(({ text }) => text)).toEqual(["El centro consume 5 millones de galones al día."]);
    expect(chipsSearch.candidates.map(({ text }) => text)).toEqual(["La fabricación usa 100 litros de agua ultrapura."]);

    const afterDataCenter = applyArticleReviewProposal(article, dataCenterProposal, dataCenterSearch.candidates[0]);
    expect(afterDataCenter).toMatchObject({ ok: true });
    if (!afterDataCenter.ok) return;
    const afterChips = applyArticleReviewProposal(afterDataCenter.value, chipsProposal, chipsSearch.candidates[0]);
    expect(afterChips).toMatchObject({ ok: true });
    if (!afterChips.ok) return;
    expect(afterChips.value.content.sections[0].content).toBe("**Contexto válido** con [fuente](https://example.org/ref). Esta otra explicación conserva `código`.");
  });

  it("blocks removal when the source text cannot be safely delimited", () => {
    const article = { title: "Agua", excerpt: "Resumen", content: { sections: [{ title: "Huella de agua", content: "Contexto y 5 millones de galones al día además de una explicación que no se puede separar" }] } };
    const proposal = getChange("consumo-de-agua-de-la-inteligencia-artificial", "water-data-center");
    const search = findArticleReviewCandidates(article, proposal);
    expect(search.status).toBe("unsafe");
    expect(search.candidates[0]).toMatchObject({ safeToApply: false, text: article.content.sections[0].content });
    expect(applyArticleReviewProposal(article, proposal, search.candidates[0])).toMatchObject({ ok: false });
    expect(article.content.sections[0].content).toBe("Contexto y 5 millones de galones al día además de una explicación que no se puede separar");
  });

  it("changes only the scoped Latin America phrase in the conclusion", () => {
    const article = { title: "Agua", excerpt: "Resumen", content: { conclusion: "Los casos de Chile y México ilustran el tema. Esta segunda oración debe permanecer intacta." } };
    const proposal = getChange("consumo-de-agua-de-la-inteligencia-artificial", "water-conclusion");
    const search = findArticleReviewCandidates(article, proposal);
    expect(search.status).toBe("unique");
    const result = applyArticleReviewProposal(article, proposal, search.candidates[0]);
    expect(result).toMatchObject({ ok: true });
    if (!result.ok) return;
    expect(result.value.content.conclusion).toBe("El caso de Chile ilustran el tema. Esta segunda oración debe permanecer intacta.");
    expect(article.content.conclusion).toContain("Los casos de Chile y México");
  });

  it("covers every consolidated editorial operation independently", () => {
    expect(ARTICLE_REVIEW_GUIDES.map((guide) => [guide.slug, guide.changes.length])).toEqual([
      ["consumo-de-agua-de-la-inteligencia-artificial", 14],
      ["agentes-de-inteligencia-artificial-para-negocios", 10],
      ["tratamiento-de-aguas-residuales-industriales-en-colombia", 1],
      ["guia-practica-implementacion-ia-empresas", 1],
    ]);
    expect(ARTICLE_REVIEW_GUIDES.flatMap((guide) => guide.changes).every((change) =>
      change.location.length > 0 && change.intent && change.status === "ready_to_bind" && !("find" in change),
    )).toBe(true);
    const transition = getChange("guia-practica-implementacion-ia-empresas", "implementation-intro");
    expect(transition.proposedText).toContain("El paso del piloto a producción");
    expect(transition.status).toBe("ready_to_bind");
    expect(transition.sourceUrls).not.toContain("https://www.portafolio.co/opinion/analisis/ia-generativa-una-decision-estrategica-608532");
  });

  it("retains safe exact replacement helper behavior for internal uses", () => {
    expect(replaceUniqueText({ text: "Frase exacta y **Markdown**." }, { find: "Frase exacta", replace: "Frase revisada" })).toEqual({ ok: true, value: { text: "Frase revisada y **Markdown**." } });
    expect(replaceUniqueText({ text: "nothing here" }, { find: "missing", replace: "x" })).toEqual({ ok: false, reason: "missing", matches: 0 });
  });
});
