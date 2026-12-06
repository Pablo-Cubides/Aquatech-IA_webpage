import { fireEvent, render, screen, within } from "@testing-library/react";
import { afterEach, describe, expect, it, vi } from "vitest";
import { ARTICLE_REVIEW_GUIDES } from "@/lib/admin/article-review-guides";
import { acceptAllReviewProposals } from "@/lib/admin/article-editing";
import ArticleEditModal, { type EditableArticleRecord } from "./ArticleEditModal";

// The agents guide is retired in production (SPEC-213 T021). These tests exercise the generic panel machinery with its
// proposals, so here the guides are loaded without the `retired` flag. The retired behaviour has its own test file.
vi.mock("@/lib/admin/article-review-guides", async (importOriginal) => {
  const original = await importOriginal<typeof import("@/lib/admin/article-review-guides")>();
  return { ...original, ARTICLE_REVIEW_GUIDES: original.ARTICLE_REVIEW_GUIDES.map((guide) => ({ ...guide, retired: undefined })) };
});

afterEach(() => { vi.restoreAllMocks(); vi.unstubAllGlobals(); });

const wastewaterArticle = (body: string): EditableArticleRecord => ({
  id: "db-1", portal: "ambiental", slug: "tratamiento-de-aguas-residuales-industriales-en-colombia",
  title: "Tratamiento de aguas residuales industriales en Colombia", excerpt: "Extracto actual",
  content: { introduction: "Introducción", sections: [{ id: "norma", title: "Reúso y normativa", content: body, subsections: [{ id: "detalle", title: "Detalle", content: "Subsección intacta" }], callout: { type: "info", title: "Nota", content: "Recuadro intacto" }, image: "/images/norma.png", customMetadata: { preserved: true } }] },
});
const getProposalCard = (label: string) => {
  const heading = screen.getByText(label);
  const card = heading.closest("li");
  if (!card) throw new Error(`Proposal card not found: ${label}`);
  return within(card);
};
const searchOnCard = (label: string) => fireEvent.click(getProposalCard(label).getByRole("button", { name: "Buscar fragmento en el original" }));
const applyOnCard = (label: string) => fireEvent.click(getProposalCard(label).getByRole("button", { name: "Aplicar esta propuesta al borrador" }));
const confirmSave = () => { fireEvent.click(screen.getByRole("button", { name: "Guardar cambios" })); fireEvent.click(screen.getByRole("button", { name: "Sí, guardar" })); };

describe("ArticleEditModal", () => {
  it("shows the selected original fragment, applies only that fragment, then PATCHes after confirmation", async () => {
    const article = wastewaterArticle("Definición (que actualizó y complementó la Resolución 1207 de 2014). Más texto en **Markdown**.");
    const savedContent = { ...article.content as object, sections: [{ ...(article.content as { sections: Array<Record<string, unknown>> }).sections[0], content: `Definición (que derogó la Resolución 1207 de 2014, según el artículo 8 de la [Resolución 1256/2021](https://normas.cra.gov.co/gestor/docs/resolucion_minambienteds_1256_2021.htm)). Más texto en **Markdown**.` }] };
    const fetchMock = vi.fn().mockResolvedValue({ ok: true, json: async () => ({ article: { ...article, content: savedContent } }) });
    vi.stubGlobal("fetch", fetchMock);
    render(<ArticleEditModal article={article} onClose={vi.fn()} onSaved={vi.fn()} />);

    searchOnCard("Resolución 1256/2021");
    expect(getProposalCard("Resolución 1256/2021").getByText("(que actualizó y complementó la Resolución 1207 de 2014)")).toBeTruthy();
    expect(fetchMock).not.toHaveBeenCalled();
    applyOnCard("Resolución 1256/2021");
    expect(screen.getAllByText(/derogó la Resolución 1207 de 2014/).length).toBeGreaterThan(0);
    expect((screen.getAllByLabelText("Texto / Markdown")[0] as HTMLTextAreaElement).value).toContain("Más texto en **Markdown**.");
    expect(fetchMock).not.toHaveBeenCalled();

    confirmSave();
    expect(await screen.findByText("Guardado en PostgreSQL.")).toBeTruthy();
    expect(fetchMock).toHaveBeenCalledOnce();
    expect(fetchMock.mock.calls[0][1].body).toBe(JSON.stringify({ content: savedContent }));
    const patch = JSON.parse(fetchMock.mock.calls[0][1].body as string);
    expect(patch.content.sections[0].subsections[0]).toEqual({ id: "detalle", title: "Detalle", content: "Subsección intacta" });
    expect(patch.content.sections[0].callout).toEqual({ type: "info", title: "Nota", content: "Recuadro intacto" });
    expect(patch.content.sections[0].image).toBe("/images/norma.png");
    expect(patch.content.sections[0].customMetadata).toEqual({ preserved: true });
  });

  it("keeps the local draft after a 503 response", async () => {
    const article = wastewaterArticle("Definición (que actualizó y complementó la Resolución 1207 de 2014).");
    const fetchMock = vi.fn().mockResolvedValue({ ok: false, json: async () => ({ error: "No se pudo confirmar el guardado en PostgreSQL." }) });
    vi.stubGlobal("fetch", fetchMock);
    render(<ArticleEditModal article={article} onClose={vi.fn()} onSaved={vi.fn()} />);
    searchOnCard("Resolución 1256/2021");
    applyOnCard("Resolución 1256/2021");
    confirmSave();
    expect(await screen.findByRole("alert")).toHaveTextContent("No se pudo confirmar el guardado en PostgreSQL");
    expect((screen.getAllByLabelText("Texto / Markdown")[0] as HTMLTextAreaElement).value).toContain("derogó la Resolución 1207 de 2014");
    expect(fetchMock).toHaveBeenCalledOnce();
  });

  it("keeps an intervening local edit if the source candidate no longer matches", () => {
    const article = wastewaterArticle("Definición (que actualizó y complementó la Resolución 1207 de 2014).");
    const fetchMock = vi.fn(); vi.stubGlobal("fetch", fetchMock);
    render(<ArticleEditModal article={article} onClose={vi.fn()} onSaved={vi.fn()} />);
    searchOnCard("Resolución 1256/2021");
    fireEvent.change(screen.getAllByLabelText("Texto / Markdown")[0], { target: { value: "Edición manual posterior." } });
    applyOnCard("Resolución 1256/2021");
    expect(screen.getByRole("alert")).toHaveTextContent("no aparece de forma única en el borrador");
    expect((screen.getAllByLabelText("Texto / Markdown")[0] as HTMLTextAreaElement).value).toBe("Edición manual posterior.");
    expect(fetchMock).not.toHaveBeenCalled();
  });

  it("reports a missing location with no candidates and leaves the original untouched", () => {
    const fetchMock = vi.fn(); vi.stubGlobal("fetch", fetchMock);
    render(<ArticleEditModal article={wastewaterArticle("Texto que no contiene la relación normativa.")} onClose={vi.fn()} onSaved={vi.fn()} />);
    searchOnCard("Resolución 1256/2021");
    expect(getProposalCard("Resolución 1256/2021").getByRole("note")).toHaveTextContent("no se encontró un fragmento candidato");
    expect((screen.getAllByLabelText("Texto / Markdown")[0] as HTMLTextAreaElement).value).toBe("Texto que no contiene la relación normativa.");
    expect(fetchMock).not.toHaveBeenCalled();
  });

  it("lets the reviewer select one of several original-record candidates", () => {
    const article: EditableArticleRecord = {
      id: "db-agents", portal: "ia", slug: "agentes-de-inteligencia-artificial-para-negocios", title: "Agentes", excerpt: "Resumen",
      content: { introduction: "Introducción", sections: [
        { id: "casos-1", title: "Casos de uso", content: "Glean reportó 100 millones de acciones en su producto." },
        { id: "casos-2", title: "Aplicaciones", content: "Glean conectaba más de 100 millones de acciones." },
      ] },
    };
    const fetchMock = vi.fn(); vi.stubGlobal("fetch", fetchMock);
    render(<ArticleEditModal article={article} onClose={vi.fn()} onSaved={vi.fn()} />);
    searchOnCard("Glean 100 millones");
    const card = getProposalCard("Glean 100 millones");
    expect(card.getByText("Conflicto: 2 candidatos")).toBeTruthy();
    expect(card.getByText("Glean conectaba más de 100 millones de acciones.")).toBeTruthy();
    fireEvent.click(card.getByLabelText(/Candidato 2/));
    fireEvent.click(card.getByRole("button", { name: "Aplicar esta propuesta al borrador" }));
    expect((screen.getAllByLabelText("Texto \/ Markdown")[1] as HTMLTextAreaElement).value).toBe("Herramientas como Glean conectan repositorios documentales y ayudan a localizar información crítica.");
    expect((screen.getAllByLabelText("Texto \/ Markdown")[0] as HTMLTextAreaElement).value).toBe("Glean reportó 100 millones de acciones en su producto.");
    expect(fetchMock).not.toHaveBeenCalled();
  });

  it("keeps every water proposal independent and shows the full available set", () => {
    const article: EditableArticleRecord = {
      id: "db-water", portal: "ia", slug: "consumo-de-agua-de-la-inteligencia-artificial", title: "Agua", excerpt: "Resumen",
      content: { introduction: "Sin los fragmentos revisados.", sections: [] },
    };
    render(<ArticleEditModal article={article} onClose={vi.fn()} onSaved={vi.fn()} />);
    // Los cinco retiros sin rastro en este registro cuentan como ya aplicados y van al bloque plegado.
    expect(screen.getAllByText(/Pendiente de vincular/).length).toBe(11);
    expect(screen.getByText("Ya aplicadas (5)")).toBeTruthy();
    expect(screen.getByText("Galones por centro de datos")).toBeTruthy();
    expect(screen.getByText("Agua para chips")).toBeTruthy();
    expect(screen.getByText("Caso Cerrillos")).toBeTruthy();
    expect(screen.getByText("Caso Querétaro / Oxfam")).toBeTruthy();
    expect(screen.getByText("Cierre de América Latina")).toBeTruthy();
  });

  it("shows an unsafe removal candidate but blocks deleting an unsegmented paragraph", () => {
    const article: EditableArticleRecord = {
      id: "db-water", portal: "ia", slug: "consumo-de-agua-de-la-inteligencia-artificial", title: "Agua", excerpt: "Resumen",
      content: { introduction: "Introducción", sections: [{ id: "footprint", title: "Huella de agua", content: "Contexto y 5 millones de galones al día además de una explicación sin puntuación" }] },
    };
    const fetchMock = vi.fn(); vi.stubGlobal("fetch", fetchMock);
    render(<ArticleEditModal article={article} onClose={vi.fn()} onSaved={vi.fn()} />);
    searchOnCard("Galones por centro de datos");
    const card = getProposalCard("Galones por centro de datos");
    expect(card.getByRole("note")).toHaveTextContent("no se pudo delimitar una oración con seguridad");
    expect(card.getByText("Contexto y 5 millones de galones al día además de una explicación sin puntuación")).toBeTruthy();
    expect(card.queryByRole("button", { name: "Aplicar esta propuesta al borrador" })).toBeNull();
    expect((screen.getAllByLabelText("Texto / Markdown")[0] as HTMLTextAreaElement).value).toBe("Contexto y 5 millones de galones al día además de una explicación sin puntuación");
    expect(fetchMock).not.toHaveBeenCalled();
  });

  describe("Aceptar todas y guardar", () => {
    const agentsArticle = (...bodies: string[]): EditableArticleRecord => ({
      id: "db-agents", portal: "ia", slug: "agentes-de-inteligencia-artificial-para-negocios", title: "Agentes", excerpt: "Resumen",
      content: { introduction: "Introducción", sections: bodies.map((body, index) => ({ id: `s-${index}`, title: index === 0 ? "Casos de uso" : "Aplicaciones", content: body, customMetadata: { keep: true } })) },
    });
    const echoFetch = (article: EditableArticleRecord) => vi.fn(async (_url: string, init: { body: string }) => ({ ok: true, json: async () => ({ article: { ...article, ...JSON.parse(init.body) } }) }));
    const clickPreview = () => fireEvent.click(screen.getByRole("button", { name: "Aceptar todas y guardar" }));
    const saveButton = () => screen.queryByRole("button", { name: /^Guardar \d+ cambios?$/ });
    // Two steps (T022): the first click only prepares and shows the preview; the save button does the PATCH.
    const clickAcceptAll = () => { clickPreview(); const save = saveButton(); if (save) fireEvent.click(save); };

    it("applies every unique proposal and PATCHes once with no confirmation step, listing the skipped ones", async () => {
      const article = agentsArticle("Glean reportó 100 millones de acciones en su producto.");
      const fetchMock = echoFetch(article); vi.stubGlobal("fetch", fetchMock);
      render(<ArticleEditModal article={article} onClose={vi.fn()} onSaved={vi.fn()} />);
      clickAcceptAll();
      expect(await screen.findByText("Guardado en PostgreSQL.")).toBeTruthy();
      expect(screen.queryByRole("alertdialog")).toBeNull();
      expect(fetchMock).toHaveBeenCalledOnce();
      const patch = JSON.parse(fetchMock.mock.calls[0][1].body);
      expect(Object.keys(patch)).toEqual(["content"]);
      expect(patch.content.sections[0].content).toBe("Herramientas como Glean conectan repositorios documentales y ayudan a localizar información crítica.");
      expect(patch.content.sections[0].customMetadata).toEqual({ keep: true });
      const summary = screen.getByRole("region", { name: "Resumen de Aceptar todas" });
      expect(within(summary).getByText("Aplicadas 1 de 10")).toBeTruthy();
      expect(within(summary).getByText("Ya aplicadas 2:")).toBeTruthy();
      expect(within(summary).getByText("Omitidas 7:")).toBeTruthy();
      expect(within(summary).getAllByText(/no se encontró un fragmento candidato/).length).toBe(7);
      expect(getProposalCard("Glean 100 millones").getByText("Aplicada y guardada")).toBeTruthy();
    });

    it("does not save when nothing is safely applicable and explains why", () => {
      const article = agentsArticle("Glean reportó 100 millones de acciones.", "Glean conectaba más de 100 millones de acciones.");
      const fetchMock = vi.fn(); vi.stubGlobal("fetch", fetchMock);
      render(<ArticleEditModal article={article} onClose={vi.fn()} onSaved={vi.fn()} />);
      clickAcceptAll();
      expect(screen.getByRole("alert")).toHaveTextContent("Ninguna propuesta nueva se puede aplicar de forma segura; no se guardó nada.");
      const summary = screen.getByRole("region", { name: "Resumen de Aceptar todas" });
      expect(within(summary).getByText("Aplicadas 0 de 10")).toBeTruthy();
      expect(within(summary).getByText(/2 candidatos en el original/)).toBeTruthy();
      expect(fetchMock).not.toHaveBeenCalled();
      expect((screen.getAllByLabelText("Texto / Markdown")[0] as HTMLTextAreaElement).value).toBe("Glean reportó 100 millones de acciones.");
    });

    describe("partial water record", () => {
      const slug = "consumo-de-agua-de-la-inteligencia-artificial";
      const proposed = (id: string) => {
        const text = ARTICLE_REVIEW_GUIDES.find((guide) => guide.slug === slug)?.changes.find((change) => change.id === id)?.proposedText;
        if (!text) throw new Error(`Missing proposed text for ${id}`);
        return text;
      };
      const centerSentence = "Un centro de datos de gran escala puede consumir hasta 5 millones de galones de agua por día, un volumen equivalente al de una ciudad de unas 50.000 personas.";
      const waterArticle = (): EditableArticleRecord => ({
        id: "db-water", portal: "ia", slug, title: proposed("water-title"), excerpt: proposed("water-excerpt"),
        content: {
          introduction: proposed("water-short-answer"),
          sections: [
            { id: "energia", title: "Transferencia de energía y datos", content: proposed("water-rice") },
            { id: "cifras", title: "Las Cifras de la Huella Hídrica: Entrenar, Usar y Fabricar", content: `Usar un modelo. El entrenamiento ocurre una vez. Riverside dio 519 ml por un correo de 100 palabras.

Operar un centro de datos grande. ${centerSentence} Frase vecina.

${proposed("water-tsmc")}` },
            { id: "latam", title: "Caso en América Latina: Cerrillos", content: proposed("water-cerrillos") },
            { id: "faq", title: "Preguntas frecuentes", content: "", subsections: [
              { id: "faq-litros", title: "¿Cuántos litros de agua consume la IA por consulta?", content: "Una consulta puede implicar alrededor de 519 mililitros de agua." },
              { id: "faq-dia", title: "¿Cuánta agua consume la IA al día y al año?", content: "Sin cifra por persona. Como ilustración (cálculo propio): 10 consultas de 100 palabras al día serían unos 5 litros, cerca de 1.894 litros al año. A escala global, hay estimaciones." },
            ] },
          ],
          conclusion: `${proposed("water-conclusion")} muestran que la falta de transparencia complica el debate.`,
        },
      });

      it("applies the five pending proposals, lists the rest as already applied and a second click is a no-op", async () => {
        const article = waterArticle();
        const fetchMock = echoFetch(article); vi.stubGlobal("fetch", fetchMock);
        render(<ArticleEditModal article={article} onClose={vi.fn()} onSaved={vi.fn()} />);
        clickAcceptAll();
        expect(await screen.findByText("Guardado en PostgreSQL.")).toBeTruthy();
        expect(fetchMock).toHaveBeenCalledOnce();
        const patch = JSON.parse(fetchMock.mock.calls[0][1].body);
        expect(Object.keys(patch)).toEqual(["content"]);
        const [, cifras, , faq] = patch.content.sections;
        expect(cifras.content).toContain(proposed("water-model-use"));
        expect(cifras.content).not.toContain("5 millones");
        expect(cifras.content).toContain("Operar un centro de datos grande. Frase vecina.");
        expect(faq.subsections[0]).toEqual({ id: "faq-litros", title: "¿Cuántos litros de agua consume la IA por consulta?", content: proposed("water-faq-519") });
        expect(faq.subsections[1].content).toBe("Sin cifra por persona. A escala global, hay estimaciones.");
        const summary = screen.getByRole("region", { name: "Resumen de Aceptar todas" });
        expect(within(summary).getByText("Aplicadas 5 de 16")).toBeTruthy();
        expect(within(summary).getByText("Ya aplicadas 11:")).toBeTruthy();
        expect(within(summary).queryByText(/Omitidas/)).toBeNull();
        expect(getProposalCard("Cálculo diario").getByText("Aplicada y guardada")).toBeTruthy();
        const cerrillosCard = screen.getAllByText("Caso Cerrillos").map((node) => node.closest("li")).find((item) => item?.textContent?.includes("Buscar fragmento"));
        expect(cerrillosCard && within(cerrillosCard).getByText("Ya aplicada")).toBeTruthy();

        // Nothing left: the panel says so and the button is off, so a second click is impossible.
        expect(screen.getByText("Nada pendiente: las 16 propuestas ya están en el artículo.")).toBeTruthy();
        const done = screen.getByRole("button", { name: "Nada pendiente" });
        expect((done as HTMLButtonElement).disabled).toBe(true);
        expect(screen.getByText("Ya aplicadas (16)")).toBeTruthy();
        expect(fetchMock).toHaveBeenCalledOnce();
      });

      it("on open shows what is pending and folds the already-applied proposals (closed by default)", () => {
        const article = waterArticle();
        render(<ArticleEditModal article={article} onClose={vi.fn()} onSaved={vi.fn()} />);
        expect(screen.getByText("Pendientes: 5")).toBeTruthy();
        expect(screen.getByText(/5 se aplican con un clic · 0 requieren revisión manual · 11 ya aplicadas/)).toBeTruthy();
        expect((screen.getByRole("button", { name: "Aceptar todas y guardar" }) as HTMLButtonElement).disabled).toBe(false);
        const folded = screen.getByLabelText("Propuestas ya aplicadas") as HTMLDetailsElement;
        expect(folded.open).toBe(false);
        expect(within(folded).getByText("Ya aplicadas (11)")).toBeTruthy();
        expect(within(folded).getByText("Caso Cerrillos")).toBeTruthy();
        const pending = screen.getByLabelText("Propuestas pendientes");
        expect(within(pending).getAllByRole("listitem").filter((item) => item.matches("ul[aria-label='Propuestas pendientes'] > li"))).toHaveLength(5);
        expect(within(pending).getByText("Cálculo diario")).toBeTruthy();
        expect(within(pending).queryByText("Caso Cerrillos")).toBeNull();
      });

      it("on open with every proposal already in the article says «Nada pendiente» and disables the button", () => {
        const corrected = acceptAllReviewProposals(waterArticle(), waterArticle(), ARTICLE_REVIEW_GUIDES.find((guide) => guide.slug === slug)?.changes ?? []).value;
        render(<ArticleEditModal article={corrected} onClose={vi.fn()} onSaved={vi.fn()} />);
        expect(screen.getByText("Nada pendiente: las 16 propuestas ya están en el artículo.")).toBeTruthy();
        expect((screen.getByRole("button", { name: "Nada pendiente" }) as HTMLButtonElement).disabled).toBe(true);
        expect(screen.queryByLabelText("Propuestas pendientes")).toBeNull();
        expect((screen.getByLabelText("Propuestas ya aplicadas") as HTMLDetailsElement).open).toBe(false);
      });

      it("keeps ambiguous records visible as pending manual work", () => {
        const base = waterArticle();
        const content = base.content as { sections: Array<Record<string, unknown>> };
        const twin = { ...base, content: { ...content, sections: [...content.sections, { id: "otra", title: "Otras cifras de huella hídrica", content: "Usar un modelo. Riverside dio 519 ml por un correo de 100 palabras." }] } };
        render(<ArticleEditModal article={twin} onClose={vi.fn()} onSaved={vi.fn()} />);
        const pending = screen.getByLabelText("Propuestas pendientes");
        expect(within(pending).getByText("Uso del modelo")).toBeTruthy();
        expect(screen.getByText(/requieren revisión manual/).textContent).toContain("1 requieren revisión manual");
      });
    });

    it("keeps the draft and never announces success when the save fails", async () => {
      const article = agentsArticle("Glean reportó 100 millones de acciones en su producto.");
      const fetchMock = vi.fn().mockResolvedValue({ ok: false, json: async () => ({ error: "No se pudo confirmar el guardado en PostgreSQL." }) });
      vi.stubGlobal("fetch", fetchMock);
      render(<ArticleEditModal article={article} onClose={vi.fn()} onSaved={vi.fn()} />);
      clickAcceptAll();
      expect(await screen.findByRole("alert")).toHaveTextContent("No se pudo confirmar el guardado en PostgreSQL");
      expect(screen.queryByText("Guardado en PostgreSQL.")).toBeNull();
      expect(screen.queryByRole("button", { name: "Deshacer" })).toBeNull();
      expect(fetchMock).toHaveBeenCalledOnce();
      expect((screen.getAllByLabelText("Texto / Markdown")[0] as HTMLTextAreaElement).value).toContain("Herramientas como Glean conectan");
    });

    it("shows the server's 400 cause (paths and rejected keys) instead of a bare «Cuerpo inválido»", async () => {
      const article = agentsArticle("Glean reportó 100 millones de acciones en su producto.");
      const fetchMock = vi.fn().mockResolvedValue({ ok: false, json: async () => ({ error: "Cuerpo inválido", rejectedKeys: ["nueva"], issues: ['content.sections.0: Unrecognized key: "nueva"'] }) });
      vi.stubGlobal("fetch", fetchMock);
      render(<ArticleEditModal article={article} onClose={vi.fn()} onSaved={vi.fn()} />);
      clickAcceptAll();
      const alert = await screen.findByRole("alert");
      expect(alert).toHaveTextContent("Cuerpo inválido. Problemas: content.sections.0: Unrecognized key: \"nueva\". Claves rechazadas: nueva.");
      expect(alert).toHaveTextContent("No se guardó nada: las propuestas aplicadas quedan en el borrador local.");
    });

    it("saves a record whose stored content has legacy keys the schema would reject, when they are unchanged", async () => {
      const legacy = (id: string) => ({ id, title: "Casos de uso", content: "Glean reportó 100 millones de acciones en su producto.", customMetadata: { keep: true }, image: "http://example.com/a.png" });
      const article: EditableArticleRecord = { id: "db-agents", portal: "ia", slug: "agentes-de-inteligencia-artificial-para-negocios", title: "Agentes", excerpt: "Resumen", content: { introduction: "Introducción", faqs: [], sections: [legacy("s".repeat(90))] } };
      const fetchMock = echoFetch(article); vi.stubGlobal("fetch", fetchMock);
      render(<ArticleEditModal article={article} onClose={vi.fn()} onSaved={vi.fn()} />);
      clickAcceptAll();
      expect(await screen.findByText("Guardado en PostgreSQL.")).toBeTruthy();
      expect(fetchMock).toHaveBeenCalledOnce();
      const patch = JSON.parse(fetchMock.mock.calls[0][1].body);
      expect(patch.content.faqs).toEqual([]);
      expect(patch.content.sections[0]).toMatchObject({ id: "s".repeat(90), customMetadata: { keep: true }, image: "http://example.com/a.png" });
      expect(patch.content.sections[0].content).toContain("Herramientas como Glean");
    });

    it("Deshacer saves the previously loaded values back with the same fields", async () => {
      const article = agentsArticle("Glean reportó 100 millones de acciones en su producto.");
      const fetchMock = echoFetch(article); vi.stubGlobal("fetch", fetchMock);
      render(<ArticleEditModal article={article} onClose={vi.fn()} onSaved={vi.fn()} />);
      clickAcceptAll();
      fireEvent.click(await screen.findByRole("button", { name: "Deshacer" }));
      expect(await screen.findByText("Se restauró la versión anterior y se guardó en PostgreSQL.")).toBeTruthy();
      expect(fetchMock).toHaveBeenCalledTimes(2);
      expect(JSON.parse(fetchMock.mock.calls[1][1].body)).toEqual({ content: article.content });
      expect((screen.getAllByLabelText("Texto / Markdown")[0] as HTMLTextAreaElement).value).toBe("Glean reportó 100 millones de acciones en su producto.");
      expect(screen.queryByRole("button", { name: "Deshacer" })).toBeNull();
    });

    it("includes already-present manual edits in the same save and says so", async () => {
      const article = agentsArticle("Glean reportó 100 millones de acciones en su producto.");
      const fetchMock = echoFetch(article); vi.stubGlobal("fetch", fetchMock);
      render(<ArticleEditModal article={article} onClose={vi.fn()} onSaved={vi.fn()} />);
      fireEvent.change(screen.getByLabelText("Extracto"), { target: { value: "Extracto corregido a mano" } });
      clickAcceptAll();
      expect(await screen.findByText("Se incluyeron también los cambios manuales que ya estaban en el borrador.")).toBeTruthy();
      expect(fetchMock).toHaveBeenCalledOnce();
      expect(Object.keys(JSON.parse(fetchMock.mock.calls[0][1].body)).sort()).toEqual(["content", "excerpt"]);
    });
  });

  it("validates with the server's closed schema first: an invalid save sends nothing and explains why", async () => {
    const article = wastewaterArticle("Definición (que actualizó y complementó la Resolución 1207 de 2014).");
    const fetchMock = vi.fn(); vi.stubGlobal("fetch", fetchMock);
    render(<ArticleEditModal article={article} onClose={vi.fn()} onSaved={vi.fn()} />);
    fireEvent.change(screen.getByLabelText("Extracto"), { target: { value: "x".repeat(501) } });
    confirmSave();
    expect(await screen.findByRole("alert")).toHaveTextContent("No se envió nada. Cuerpo inválido. Problemas: excerpt:");
    expect(fetchMock).not.toHaveBeenCalled();
  });

  describe("Etiquetas (SPEC-213 T018)", () => {
    const withTags = (tags?: string[]): EditableArticleRecord => ({ ...wastewaterArticle("Definición (que actualizó y complementó la Resolución 1207 de 2014)."), tags });
    const echo = (article: EditableArticleRecord) => vi.fn(async (_url: string, init: { body: string }) => ({ ok: true, json: async () => ({ article: { ...article, ...JSON.parse(init.body) } }) }));

    it("preloads the current tags, normalizes what is typed and PATCHes only tags", async () => {
      const article = withTags(["fundamentos-inteligencia-artificial", "IA"]);
      const fetchMock = echo(article); vi.stubGlobal("fetch", fetchMock);
      render(<ArticleEditModal article={article} onClose={vi.fn()} onSaved={vi.fn()} />);
      const input = screen.getByLabelText("Etiquetas") as HTMLInputElement;
      expect(input.value).toBe("fundamentos-inteligencia-artificial, IA");
      expect(screen.getByText(/2 de 7; para publicar se necesitan al menos 3/)).toBeTruthy();
      fireEvent.change(input, { target: { value: "fundamentos-inteligencia-artificial,  IA , agua, ia, sostenibilidad," } });
      expect(screen.getByText(/4 de 7/)).toBeTruthy();
      confirmSave();
      expect(await screen.findByText("Guardado en PostgreSQL.")).toBeTruthy();
      expect(fetchMock).toHaveBeenCalledOnce();
      expect(JSON.parse(fetchMock.mock.calls[0][1].body)).toEqual({ tags: ["fundamentos-inteligencia-artificial", "IA", "agua", "sostenibilidad"] });
    });

    it("does not send an invalid list (more than 7, or a tag over 40 characters) and says why", async () => {
      const article = withTags(["a", "b"]);
      const fetchMock = vi.fn(); vi.stubGlobal("fetch", fetchMock);
      render(<ArticleEditModal article={article} onClose={vi.fn()} onSaved={vi.fn()} />);
      fireEvent.change(screen.getByLabelText("Etiquetas"), { target: { value: "a,b,c,d,e,f,g,h" } });
      expect(screen.getByText("Máximo 7 etiquetas.")).toBeTruthy();
      confirmSave();
      expect(await screen.findByRole("alert")).toHaveTextContent("No se envió nada.");
      fireEvent.change(screen.getByLabelText("Etiquetas"), { target: { value: `a,${"x".repeat(41)}` } });
      expect(screen.getByText("Cada etiqueta admite hasta 40 caracteres.")).toBeTruthy();
      expect(fetchMock).not.toHaveBeenCalled();
    });

    it("works on a record that has no tags yet and leaves the patch empty until something changes", () => {
      const article = withTags(undefined);
      render(<ArticleEditModal article={article} onClose={vi.fn()} onSaved={vi.fn()} />);
      expect((screen.getByLabelText("Etiquetas") as HTMLInputElement).value).toBe("");
      expect((screen.getByRole("button", { name: "Guardar cambios" }) as HTMLButtonElement).disabled).toBe(true);
      fireEvent.change(screen.getByLabelText("Etiquetas"), { target: { value: "IA, agua, datos" } });
      expect((screen.getByRole("button", { name: "Guardar cambios" }) as HTMLButtonElement).disabled).toBe(false);
    });
  });

  it("applies Article 4's confirmed transition locally while excluding Portafolio and saving nothing", () => {
    const article: EditableArticleRecord = {
      id: "db-guide", portal: "ia", slug: "guia-practica-implementacion-ia-empresas", title: "Guía práctica para implementar IA en empresas", excerpt: "Extracto actual",
      content: { introduction: "Según ANDI y Fedesoft, el 80 % de las iniciativas no supera el piloto.", sections: [{ id: "intro", title: "Introducción", content: "Una frase sobre adopción." }] },
    };
    const fetchMock = vi.fn(); vi.stubGlobal("fetch", fetchMock);
    render(<ArticleEditModal article={article} onClose={vi.fn()} onSaved={vi.fn()} />);
    const card = getProposalCard("Introducción: transición sin cifras");
    expect(card.getByText(/El paso del piloto a producción/)).toBeTruthy();
    expect(card.getByText(/El paso del piloto a producción/).textContent).not.toMatch(/Portafolio|29 %|33 %|80 %/);
    searchOnCard("Introducción: transición sin cifras");
    applyOnCard("Introducción: transición sin cifras");
    expect((screen.getAllByLabelText("Introducción")[0] as HTMLTextAreaElement).value).toContain("El paso del piloto a producción");
    expect(card.getByText("Aplicado localmente")).toBeTruthy();
    expect(fetchMock).not.toHaveBeenCalled();
  });
});
