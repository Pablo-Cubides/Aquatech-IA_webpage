import { describe, expect, it } from "vitest";
import { ARTICLE_REVIEW_GUIDES } from "./article-review-guides";
import type { ArticleReviewChange } from "./article-review-guides";
import { acceptAllReviewProposals, applyArticleReviewProposal, buildArticleEditPatch, explainPublicationFailure, normalizeTags, findArticleReviewCandidates, replaceUniqueText } from "./article-editing";

function getChange(slug: string, id: string) {
  const proposal = ARTICLE_REVIEW_GUIDES.find((guide) => guide.slug === slug)?.changes.find((change) => change.id === id);
  if (!proposal) throw new Error(`Missing editorial proposal ${slug}/${id}`);
  return proposal;
}

function guideChanges(slug: string) {
  const guide = ARTICLE_REVIEW_GUIDES.find((item) => item.slug === slug);
  if (!guide) throw new Error(`Missing editorial guide ${slug}`);
  return guide.changes;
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
          content: "**Contexto válido** con [fuente](https://example.org/ref). El centro consume 5 millones de galones al día. La fabricación usa 100 litros de agua ultrapura y 140–160 litros de agua ordinaria. Esta otra explicación conserva `código`.",
        }],
      },
    };
    const dataCenterProposal = getChange("consumo-de-agua-de-la-inteligencia-artificial", "water-data-center");
    const chipsProposal = getChange("consumo-de-agua-de-la-inteligencia-artificial", "water-chips");
    const dataCenterSearch = findArticleReviewCandidates(article, dataCenterProposal);
    const chipsSearch = findArticleReviewCandidates(article, chipsProposal);
    expect(dataCenterSearch.candidates.map(({ text }) => text)).toEqual(["El centro consume 5 millones de galones al día."]);
    expect(chipsSearch.candidates.map(({ text }) => text)).toEqual(["La fabricación usa 100 litros de agua ultrapura y 140–160 litros de agua ordinaria."]);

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
    expect(result.value.content.conclusion).toBe("El caso de Chile ilustra el tema. Esta segunda oración debe permanecer intacta.");
    expect(article.content.conclusion).toContain("Los casos de Chile y México");
  });

  it("covers every consolidated editorial operation independently", () => {
    expect(ARTICLE_REVIEW_GUIDES.map((guide) => [guide.slug, guide.changes.length])).toEqual([
      ["consumo-de-agua-de-la-inteligencia-artificial", 16],
      ["agentes-de-inteligencia-artificial-para-negocios", 10],
      ["tratamiento-de-aguas-residuales-industriales-en-colombia", 1],
      ["guia-practica-implementacion-ia-empresas", 2],
    ]);
    expect(ARTICLE_REVIEW_GUIDES.flatMap((guide) => guide.changes).every((change) =>
      change.location.length > 0 && change.intent && change.status === "ready_to_bind" && !("find" in change),
    )).toBe(true);
    const transition = getChange("guia-practica-implementacion-ia-empresas", "implementation-intro");
    expect(transition.proposedText).toContain("El paso del piloto a producción");
    expect(transition.status).toBe("ready_to_bind");
    expect(transition.sourceUrls).not.toContain("https://www.portafolio.co/opinion/analisis/ia-generativa-una-decision-estrategica-608532");
  });

  describe("sentence-level replacements", () => {
    const first = "Los chips modernos consumen mucha energía.";
    const rice = "Según investigaciones de la Universidad de Stanford, hasta el 90 % de la energía se gasta moviendo datos entre la memoria y el procesador.";
    const last = "Por eso el diseño del hardware importa tanto como el software.";
    const mixed = (content: string) => ({ title: "Agua", excerpt: "Resumen", content: { sections: [{ title: "Transferencia de energía y datos", content }] } });

    it("replaces only the sentence that holds the claim and keeps neighbors byte for byte", () => {
      const article = mixed(`${first} ${rice} ${last}`);
      const proposal = getChange("consumo-de-agua-de-la-inteligencia-artificial", "water-rice");
      const search = findArticleReviewCandidates(article, proposal);
      expect(search.status).toBe("unique");
      expect(search.candidates[0].text).toBe(rice);
      const result = applyArticleReviewProposal(article, proposal, search.candidates[0]);
      expect(result).toMatchObject({ ok: true });
      if (!result.ok) return;
      expect(result.value.content.sections[0].content).toBe(`${first} ${proposal.proposedText} ${last}`);
    });

    it("keeps list markers and other items when the claim is one bullet", () => {
      const article = mixed(`- Dato uno.\n- ${rice}\n- Dato tres.`);
      const proposal = getChange("consumo-de-agua-de-la-inteligencia-artificial", "water-rice");
      const outcome = acceptAllReviewProposals(article, article, [proposal]);
      expect(outcome.applied).toEqual(["water-rice"]);
      expect(outcome.value.content.sections[0].content).toBe(`- Dato uno.\n- ${proposal.proposedText}\n- Dato tres.`);
    });

    it("accept-all on a mixed paragraph never deletes unrelated text", () => {
      const article = mixed(`${first} ${rice} ${last}`);
      const outcome = acceptAllReviewProposals(article, article, guideChanges("consumo-de-agua-de-la-inteligencia-artificial"));
      expect(outcome.applied).toContain("water-rice");
      const content = outcome.value.content.sections[0].content;
      expect(content.startsWith(first)).toBe(true);
      expect(content.endsWith(last)).toBe(true);
    });

    it("omits a replacement when the cues appear in several sentences or no boundary can be found", () => {
      const proposal = getChange("consumo-de-agua-de-la-inteligencia-artificial", "water-rice");
      const twoSentences = mixed(`${rice} Otra vez el 90 % en la memoria del equipo.`);
      expect(findArticleReviewCandidates(twoSentences, proposal).status).toBe("ambiguous");
      expect(acceptAllReviewProposals(twoSentences, twoSentences, [proposal]).applied).toEqual([]);
      const noBoundary = mixed("Hasta el 90 % de la energía se gasta moviendo datos entre la memoria y el procesador sin puntuación");
      expect(findArticleReviewCandidates(noBoundary, proposal).status).toBe("unsafe");
      expect(acceptAllReviewProposals(noBoundary, noBoundary, [proposal]).applied).toEqual([]);
    });

    it("an explicit paragraph proposal replaces only its own block", () => {
      const article = { title: "Agua", excerpt: "Resumen", content: { sections: [{ title: "Huella de agua", content: "Usar un modelo. El entrenamiento es único. Una estimación dio 519 ml por un correo de 100 palabras con GPT-4.\n\nPárrafo vecino intacto." }] } };
      const proposal = getChange("consumo-de-agua-de-la-inteligencia-artificial", "water-model-use");
      expect(proposal.granularity).toBe("paragraph");
      const search = findArticleReviewCandidates(article, proposal);
      expect(search.status).toBe("unique");
      const result = applyArticleReviewProposal(article, proposal, search.candidates[0]);
      expect(result).toMatchObject({ ok: true });
      if (!result.ok) return;
      expect(result.value.content.sections[0].content).toBe(`${proposal.proposedText}\n\nPárrafo vecino intacto.`);
    });

    it("FAQ replacement keeps the question when it shares a block with the answer", () => {
      const proposal = getChange("agentes-de-inteligencia-artificial-para-negocios", "agents-gartner-faq");
      const article = { title: "A", excerpt: "B", content: "## Preguntas frecuentes\n\n**¿Qué predice Gartner sobre 2026?** Gartner afirma que el 40 % de las apps tendrá agentes en 2026.\n\nTexto posterior." };
      const search = findArticleReviewCandidates(article, proposal);
      expect(search.status).toBe("unique");
      expect(search.candidates[0].text).toBe("Gartner afirma que el 40 % de las apps tendrá agentes en 2026.");
      const result = applyArticleReviewProposal(article, proposal, search.candidates[0]);
      expect(result).toMatchObject({ ok: true });
      if (!result.ok) return;
      expect(result.value.content).toBe(`## Preguntas frecuentes\n\n**¿Qué predice Gartner sobre 2026?** ${proposal.proposedText}\n\nTexto posterior.`);
    });

    it("FAQ replacement never binds a separate question field and blocks inseparable question text", () => {
      const proposal = getChange("agentes-de-inteligencia-artificial-para-negocios", "agents-gartner-faq");
      const separate = { title: "A", excerpt: "B", content: { faqs: [{ question: "¿Qué predice Gartner sobre 2026?", answer: "Gartner afirma 40 % en 2026." }] } };
      const search = findArticleReviewCandidates(separate, proposal);
      expect(search.candidates.map((candidate) => candidate.path)).toEqual(["faqs[0].answer"]);
      const tangled = { title: "A", excerpt: "B", content: { faqs: [{ question: "Pregunta", answer: "Gartner dice: ¿qué pasa en 2026? Nadie lo sabe." }] } };
      const blocked = findArticleReviewCandidates(tangled, proposal);
      expect(blocked.status).toBe("unsafe");
      expect(acceptAllReviewProposals(tangled, tangled, [proposal]).applied).toEqual([]);
    });
  });

  describe("accept-all", () => {
    const waterGuide = () => guideChanges("consumo-de-agua-de-la-inteligencia-artificial");
    const synthetic = (id: string, term: string, proposedText: string): ArticleReviewChange => ({ id, label: id, slug: "x", field: "content", location: "intro.x", intent: "replace", proposedText, sourceUrls: [], rationale: "", status: "ready_to_bind", matchTerms: [term] });

    it("applies only the unique safe proposals in one pass and lists every skipped one with a reason", () => {
      const article = { title: "Agua", excerpt: "Resumen", content: { introduction: "Intro", sections: [{ id: "footprint", title: "Huella de agua", content: "**Contexto** con [fuente](https://example.org/ref). El centro consume 5 millones de galones al día. La fabricación usa 100 litros de agua ultrapura y 140–160 litros de agua ordinaria. Fin con `código`." }] } };
      const outcome = acceptAllReviewProposals(article, article, waterGuide());
      expect(outcome.total).toBe(16);
      expect(outcome.applied).toEqual(["water-title", "water-excerpt", "water-data-center", "water-chips"]);
      expect(outcome.skipped).toHaveLength(9);
      expect(outcome.alreadyApplied.map((item) => item.id)).toEqual(["water-daily", "water-michigan", "water-queretaro"]);
      expect(outcome.value.title).toBe("¿Cuánta agua consume la IA? Lo que se sabe y lo que no");
      expect(outcome.skipped.every((item) => item.label && item.reason)).toBe(true);
      expect(outcome.value.content.sections[0].content).toBe("**Contexto** con [fuente](https://example.org/ref). Fin con `código`.");
      expect(article.content.sections[0].content).toContain("5 millones de galones");
    });

    it("skips ambiguous and unsafe proposals instead of guessing", () => {
      const agents = guideChanges("agentes-de-inteligencia-artificial-para-negocios");
      const ambiguous = { title: "A", excerpt: "B", content: { introduction: "x", sections: [{ title: "Casos de uso", content: "Glean reportó 100 millones de acciones." }, { title: "Aplicaciones", content: "Glean conectaba más de 100 millones de acciones." }] } };
      const outcome = acceptAllReviewProposals(ambiguous, ambiguous, agents);
      expect(outcome.applied).toEqual([]);
      expect(outcome.skipped.find((item) => item.id === "agents-glean")?.reason).toContain("2 candidatos");
      expect(outcome.value).toBe(ambiguous);

      const unsafe = { title: "Agua", excerpt: "Resumen", content: { sections: [{ title: "Huella de agua", content: "Contexto y 5 millones de galones al día sin puntuación" }] } };
      const unsafeOutcome = acceptAllReviewProposals(unsafe, unsafe, waterGuide());
      expect(unsafeOutcome.applied).toEqual(["water-title", "water-excerpt"]);
      expect(unsafeOutcome.value.content).toEqual(unsafe.content);
      expect(unsafeOutcome.skipped.find((item) => item.id === "water-data-center")?.reason).toContain("delimitar");
      expect(unsafe.content.sections[0].content).toBe("Contexto y 5 millones de galones al día sin puntuación");
    });

    it("omits a proposal whose fragment was already changed by an earlier proposal in the same block", () => {
      const article = { title: "T", excerpt: "E", content: { introduction: "Alfa y gamma en el mismo bloque." } };
      const outcome = acceptAllReviewProposals(article, article, [synthetic("a", "alfa", "Nuevo A."), synthetic("b", "gamma", "Nuevo B.")]);
      expect(outcome.applied).toEqual(["a"]);
      expect(outcome.skipped).toEqual([expect.objectContaining({ id: "b", reason: expect.stringContaining("ya no aparece de forma única") })]);
      expect(outcome.value.content.introduction).toBe("Nuevo A.");
    });

    it("never touches fields without a safe match and ignores pending proposals", () => {
      const article = { title: "T", excerpt: "E", content: { introduction: "Sin coincidencias.", sections: [{ title: "S", content: "Texto ajeno." }] } };
      const pending = { ...synthetic("p", "x", "y"), status: "pending_source" as const };
      const outcome = acceptAllReviewProposals(article, article, [pending, synthetic("m", "inexistente", "z")]);
      expect(outcome.applied).toEqual([]);
      expect(outcome.skipped.map((item) => item.id)).toEqual(["p", "m"]);
      expect(JSON.stringify(outcome.value)).toBe(JSON.stringify(article));
    });
  });

  describe("partial water record (SPEC-213 T014)", () => {
    const slug = "consumo-de-agua-de-la-inteligencia-artificial";
    const changes = () => guideChanges(slug);
    const text = (id: string) => {
      const proposed = getChange(slug, id).proposedText;
      if (!proposed) throw new Error(`Proposal ${id} has no proposed text`);
      return proposed;
    };
    const dailyAnswer = "Las fuentes citadas no dan una cifra por persona. Como ilustración (cálculo propio, no una medición): 10 consultas de 100 palabras al día serían unos 5 litros diarios, cerca de 1.894 litros al año. A escala global, las estimaciones para 2025 van de 312.500 a 764.600 millones de litros al año, es decir, entre unos 856 y 2.095 millones de litros por día.";
    const dailyKept = "Las fuentes citadas no dan una cifra por persona. A escala global, las estimaciones para 2025 van de 312.500 a 764.600 millones de litros al año, es decir, entre unos 856 y 2.095 millones de litros por día.";
    const centerSentence = "Un centro de datos de gran escala puede consumir hasta 5 millones de galones de agua por día, un volumen equivalente al de una ciudad de unas 50.000 personas.";
    const oldModelUse = "Usar un modelo. El entrenamiento ocurre una vez, pero el uso se repite. Una estimación de la Universidad de California en Riverside dio 519 ml por un correo de 100 palabras.";
    const oldPerQuery = "Una sola consulta puede implicar alrededor de 519 mililitros de agua, según una estimación de prensa.";
    const partial = () => ({
      title: text("water-title"),
      excerpt: text("water-excerpt"),
      content: {
        introduction: text("water-short-answer"),
        sections: [
          { id: "energia", title: "Transferencia de energía y datos", content: `Los chips consumen energía. ${text("water-rice")} El hardware importa.` },
          {
            id: "cifras",
            title: "Las Cifras de la Huella Hídrica: Entrenar, Usar y Fabricar",
            content: `Entrenar un modelo. Se evaporaron unos 700.000 litros.\n\n${oldModelUse}\n\nOperar un centro de datos grande. ${centerSentence} Esta frase vecina debe sobrevivir.\n\n${text("water-tsmc")}`,
          },
          { id: "latam", title: "Caso en América Latina: Cerrillos", content: text("water-cerrillos") },
          {
            id: "faq",
            title: "Preguntas frecuentes",
            content: "",
            subsections: [
              { title: "¿Cuántos litros de agua consume la IA por consulta?", content: oldPerQuery },
              { title: "¿Cuánta agua consume la IA al día y al año?", content: dailyAnswer },
            ],
          },
        ],
        conclusion: `${text("water-conclusion")} muestran que la falta de transparencia complica el debate.`,
      },
    });

    it("keeps the model-use paragraph unique and scopes section proposals away from the intro and FAQ", () => {
      const article = partial();
      const modelUse = findArticleReviewCandidates(article, getChange(slug, "water-model-use"));
      expect(modelUse.status).toBe("unique");
      expect(modelUse.candidates[0].text).toBe(oldModelUse);
      const center = findArticleReviewCandidates(article, getChange(slug, "water-data-center"));
      expect(center.status).toBe("unique");
      expect(center.candidates[0].text).toBe(centerSentence);
    });

    it("applies only the five pending proposals and reports the rest as already applied", () => {
      const article = partial();
      const before = JSON.stringify(article);
      const outcome = acceptAllReviewProposals(article, article, changes());
      expect(outcome.applied.slice().sort()).toEqual(["water-conclusion-verb", "water-daily", "water-data-center", "water-faq-519", "water-model-use"]);
      expect(outcome.skipped).toEqual([]);
      expect(outcome.alreadyApplied.map((item) => item.id).sort()).toEqual(
        ["water-chips", "water-cerrillos", "water-conclusion", "water-excerpt", "water-latin-heading", "water-michigan", "water-queretaro", "water-rice", "water-short-answer", "water-title", "water-tsmc"].sort(),
      );
      expect(JSON.stringify(article)).toBe(before);

      const next = outcome.value.content;
      const sections = next.sections;
      expect(sections[1].content).toBe(`Entrenar un modelo. Se evaporaron unos 700.000 litros.\n\n${text("water-model-use")}\n\nOperar un centro de datos grande. Esta frase vecina debe sobrevivir.\n\n${text("water-tsmc")}`);
      expect(sections[3].subsections?.[0]).toEqual({ title: "¿Cuántos litros de agua consume la IA por consulta?", content: text("water-faq-519") });
      expect(sections[3].subsections?.[1]).toEqual({ title: "¿Cuánta agua consume la IA al día y al año?", content: dailyKept });
      expect(next.introduction).toBe(article.content.introduction);
      expect(sections[0].content).toBe(article.content.sections[0].content);
      expect(sections[2].content).toBe(article.content.sections[2].content);
      expect(next.conclusion).toBe("El caso de Chile muestra que la falta de transparencia complica el debate.");
    });

    it("is idempotent: a second pass over the result applies nothing and loses nothing", () => {
      const first = acceptAllReviewProposals(partial(), partial(), changes());
      const second = acceptAllReviewProposals(first.value, first.value, changes());
      expect(second.applied).toEqual([]);
      expect(second.skipped).toEqual([]);
      expect(second.alreadyApplied).toHaveLength(changes().length);
      expect(JSON.stringify(second.value)).toBe(JSON.stringify(first.value));
    });

    it("an already-applied proposal never blocks the pending ones nor counts as skipped", () => {
      const article = partial();
      const outcome = acceptAllReviewProposals(article, article, changes());
      expect(outcome.alreadyApplied.every((item) => item.label && item.reason)).toBe(true);
      expect(outcome.alreadyApplied.find((item) => item.id === "water-rice")?.reason).toContain("ya está en el artículo");
      expect(outcome.applied).toContain("water-model-use");
    });

    it("does not reach into the FAQ or intro with section proposals, and ambiguity still skips", () => {
      const article = partial();
      // The FAQ answer now also says "Usar un modelo ... 519 ml": a section proposal must not see it.
      const withFaq = { ...article, content: { ...article.content, sections: article.content.sections.map((section) => section.id === "faq" ? { ...section, subsections: [{ title: "¿Cuántos litros?", content: oldModelUse }] } : section) } };
      expect(findArticleReviewCandidates(withFaq, getChange(slug, "water-model-use")).status).toBe("unique");
      // Two real body paragraphs with the same lead-in are ambiguous and must be skipped, never guessed.
      const twin = { ...article, content: { ...article.content, sections: [...article.content.sections, { id: "otro", title: "Otras cifras de huella hídrica", content: oldModelUse }] } };
      const outcome = acceptAllReviewProposals(twin, twin, [getChange(slug, "water-model-use")]);
      expect(outcome.applied).toEqual([]);
      expect(outcome.skipped).toEqual([expect.objectContaining({ id: "water-model-use", reason: expect.stringContaining("2 candidatos") })]);
    });

    it("a plural verb glued to the replaced phrase is made singular so the sentence agrees", () => {
      const article = { title: "T", excerpt: "E", content: { conclusion: "Los casos de Chile y México muestran que la falta de transparencia pesa. Otra frase." } };
      const outcome = acceptAllReviewProposals(article, article, changes());
      expect(outcome.applied).toContain("water-conclusion");
      expect(outcome.applied).not.toContain("water-conclusion-verb");
      expect(outcome.value.content.conclusion).toBe("El caso de Chile muestra que la falta de transparencia pesa. Otra frase.");
      expect(outcome.alreadyApplied.map((item) => item.id)).toContain("water-conclusion-verb");
    });

    it("fixes the published «El caso de Chile muestran» and reports it as already applied afterwards", () => {
      const article = { title: "T", excerpt: "E", content: { conclusion: "En síntesis. El caso de Chile muestran que la falta de transparencia pesa. Última frase." } };
      const verb = getChange(slug, "water-conclusion-verb");
      const search = findArticleReviewCandidates(article, verb);
      expect(search.status).toBe("unique");
      expect(search.candidates[0].text).toBe("El caso de Chile muestran");
      const first = acceptAllReviewProposals(article, article, [getChange(slug, "water-conclusion"), verb]);
      expect(first.alreadyApplied.map((item) => item.id)).toEqual(["water-conclusion"]);
      expect(first.applied).toEqual(["water-conclusion-verb"]);
      expect(first.value.content.conclusion).toBe("En síntesis. El caso de Chile muestra que la falta de transparencia pesa. Última frase.");
      const second = acceptAllReviewProposals(first.value, first.value, [getChange(slug, "water-conclusion"), verb]);
      expect(second.applied).toEqual([]);
      expect(second.skipped).toEqual([]);
      expect(second.alreadyApplied.map((item) => item.id)).toEqual(["water-conclusion", "water-conclusion-verb"]);
    });

    it("the verb fix never reaches body text and ignores a conclusion that already agrees", () => {
      const body = { title: "T", excerpt: "E", content: { sections: [{ id: "x", title: "Cierre de la sección", content: "El caso de Chile muestran algo." }] } };
      expect(findArticleReviewCandidates(body, getChange(slug, "water-conclusion-verb")).status).toBe("missing");
      const agreed = { title: "T", excerpt: "E", content: { conclusion: "El caso de Chile muestra que la falta de transparencia pesa." } };
      expect(acceptAllReviewProposals(agreed, agreed, [getChange(slug, "water-conclusion-verb")]).alreadyApplied.map((item) => item.id)).toEqual(["water-conclusion-verb"]);
    });

    it("never offers the 519 FAQ proposal for an answer outside the FAQ and keeps the question", () => {
      const body = { title: "T", excerpt: "E", content: { sections: [{ id: "x", title: "Huella hídrica", content: oldPerQuery }] } };
      expect(findArticleReviewCandidates(body, getChange(slug, "water-faq-519")).status).toBe("missing");
      const faq = findArticleReviewCandidates(partial(), getChange(slug, "water-faq-519"));
      expect(faq.status).toBe("unique");
      expect(faq.candidates[0].path).not.toMatch(/title|question/);
    });
  });

  describe("guide introduction: sentence without referent (SPEC-213 T016)", () => {
    const slug = "guia-practica-implementacion-ia-empresas";
    const approved = "La adopción de tecnologías avanzadas en el entorno corporativo latinoamericano ha dejado de ser una opción experimental para convertirse en un imperativo de eficiencia operativa. Sin embargo, la brecha entre la expectativa ejecutiva y el despliegue efectivo en entornos de producción sigue siendo considerable. El paso del piloto a producción requiere seleccionar casos de uso con criterios claros, gobernar los datos y alinearlos con la arquitectura de la organización. A continuación, presentamos una metodología para abordar esos aspectos.";
    const orphan = "Este fenómeno no responde a deficiencias intrínsecas de los modelos algorítmicos, sino a la falta de una metodología rigurosa de priorización, gobernanza de datos y alineación con la arquitectura transaccional de la organización.";
    const record = (introduction: string, extra: Array<{ id: string; title: string; content: string }> = []) => ({
      title: "Guía", excerpt: "Resumen", content: { introduction, sections: [{ id: "uno", title: "Primera parte", content: "Texto de la primera parte." }, ...extra] },
    });

    it("removes only that sentence from the published introduction, keeping the previous period and the rest byte for byte", () => {
      const article = record(`${approved} ${orphan}`);
      const proposal = getChange(slug, "guide-intro-fenomeno");
      const search = findArticleReviewCandidates(article, proposal);
      expect(search.status).toBe("unique");
      expect(search.candidates[0].text).toBe(orphan);
      const outcome = acceptAllReviewProposals(article, article, guideChanges(slug));
      expect(outcome.applied).toEqual(["guide-intro-fenomeno"]);
      expect(outcome.alreadyApplied.map((item) => item.id)).toEqual(["implementation-intro"]);
      expect(outcome.skipped).toEqual([]);
      expect(outcome.value.content.introduction).toBe(approved);
      expect(outcome.value.content.sections).toEqual(article.content.sections);
      const second = acceptAllReviewProposals(outcome.value, outcome.value, guideChanges(slug));
      expect(second.applied).toEqual([]);
      expect(second.skipped).toEqual([]);
      expect(second.alreadyApplied.map((item) => item.id)).toEqual(["implementation-intro", "guide-intro-fenomeno"]);
      expect(second.value.content.introduction).toBe(approved);
    });

    it("never touches the same sentence outside the introduction", () => {
      const body = record(approved, [{ id: "dos", title: "Cuerpo", content: `Contexto. ${orphan} Cierre.` }]);
      const outcome = acceptAllReviewProposals(body, body, [getChange(slug, "guide-intro-fenomeno")]);
      expect(outcome.applied).toEqual([]);
      expect(outcome.value.content.sections[1].content).toBe(`Contexto. ${orphan} Cierre.`);
      expect(outcome.value.content.introduction).toBe(approved);
    });

    it("omits it when several introduction sentences match instead of guessing", () => {
      const twice = record(`${approved} ${orphan} Este fenómeno también aparece por deficiencias intrínsecas del proceso.`);
      expect(findArticleReviewCandidates(twice, getChange(slug, "guide-intro-fenomeno")).status).toBe("ambiguous");
      const outcome = acceptAllReviewProposals(twice, twice, [getChange(slug, "guide-intro-fenomeno")]);
      expect(outcome.applied).toEqual([]);
      expect(outcome.skipped).toEqual([expect.objectContaining({ id: "guide-intro-fenomeno", reason: expect.stringContaining("2 candidatos") })]);
      expect(outcome.value).toBe(twice);
    });
  });

  describe("tags and publication hints (SPEC-213 T018)", () => {
    it("normalizeTags trims, drops empties and duplicates (case-insensitive) and keeps order", () => {
      expect(normalizeTags(" IA , agua,, Agua ; sostenibilidad\n  datos   abiertos ")).toEqual(["IA", "agua", "sostenibilidad", "datos abiertos"]);
      expect(normalizeTags("")).toEqual([]);
    });

    it("the patch carries only tags when only tags changed", () => {
      const before = { title: "T", excerpt: "E", content: { introduction: "i" }, tags: ["a", "b"] };
      expect(buildArticleEditPatch(before, { ...before, tags: ["a", "b", "c"] })).toEqual({ tags: ["a", "b", "c"] });
      expect(buildArticleEditPatch(before, { ...before, tags: ["a", "b"] })).toEqual({});
      expect(buildArticleEditPatch({ ...before, tags: undefined }, { ...before, tags: undefined })).toEqual({});
    });

    it("explains what is missing when the publication contract rejects the article, and sends the owner to the editor", () => {
      const failure = { error: "El artículo no cumple el contrato de publicación: tags: Must have at least 3 tags", contract: "blogArticleSchema", issues: ["tags: Must have at least 3 tags"] };
      const explained = explainPublicationFailure(failure);
      expect(explained.openEditor).toBe(true);
      expect(explained.message).toContain("Agrega al menos 3 etiquetas");
      expect(explained.message).toContain("tags: Must have at least 3 tags");
    });

    it("keeps unrelated errors as they are and does not open the editor", () => {
      expect(explainPublicationFailure({ error: "No se encontró el artículo" })).toEqual({ message: "No se encontró el artículo", openEditor: false });
      expect(explainPublicationFailure({})).toEqual({ message: "No se pudo actualizar el estado.", openEditor: false });
      const other = explainPublicationFailure({ contract: "blogArticleSchema", issues: ["heroImage: URL no permitida"] });
      expect(other.openEditor).toBe(false);
      expect(other.message).toContain("heroImage: URL no permitida");
    });
  });

  it("retains safe exact replacement helper behavior for internal uses", () => {
    expect(replaceUniqueText({ text: "Frase exacta y **Markdown**." }, { find: "Frase exacta", replace: "Frase revisada" })).toEqual({ ok: true, value: { text: "Frase revisada y **Markdown**." } });
    expect(replaceUniqueText({ text: "nothing here" }, { find: "missing", replace: "x" })).toEqual({ ok: false, reason: "missing", matches: 0 });
  });
});
