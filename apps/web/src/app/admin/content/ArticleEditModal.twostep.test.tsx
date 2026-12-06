import { fireEvent, render, screen, within } from "@testing-library/react";
import { afterEach, describe, expect, it, vi } from "vitest";
import ArticleEditModal, { type EditableArticleRecord } from "./ArticleEditModal";

// «Aceptar todas» en dos pasos (SPEC-213 T022): el primer clic solo muestra resumen y diff; guardar es otro clic.
vi.mock("@/lib/admin/article-review-guides", () => ({
  ARTICLE_REVIEW_GUIDES: [{
    portal: "ia", slug: "demo", title: "Guía de prueba",
    changes: [
      { id: "swap", label: "Cambiar cifra", slug: "demo", field: "content", location: "section.cooling", intent: "replace", proposedText: "La cifra correcta es 40 %.", sourceUrls: [], rationale: "r", status: "ready_to_bind", matchTerms: ["cifra", "97"] },
      { id: "drop", label: "Quitar párrafo", slug: "demo", field: "content", location: "intro.x", intent: "remove", granularity: "paragraph", sourceUrls: [], rationale: "r", status: "ready_to_bind", matchTerms: ["Oxfam", "Querétaro"] },
    ],
  }],
}));

afterEach(() => { vi.restoreAllMocks(); vi.unstubAllGlobals(); });

const echoFetch = (article: EditableArticleRecord) => vi.fn(async (_url: string, init: { body: string }) => ({ ok: true, json: async () => ({ article: { ...article, ...JSON.parse(init.body) } }) }));
const accept = () => fireEvent.click(screen.getByRole("button", { name: "Aceptar todas y guardar" }));
const saveButton = () => screen.getByRole("button", { name: /^Guardar \d+ cambios?$/ }) as HTMLButtonElement;

describe("ArticleEditModal: Aceptar todas en dos pasos", () => {
  const article: EditableArticleRecord = {
    id: "db-demo", portal: "ia", slug: "demo", title: "Demo", excerpt: "Resumen",
    content: { introduction: "palabra0 palabra1 palabra2 palabra3 palabra4 palabra5 palabra6 palabra7 palabra8 palabra9 palabra10 palabra11 palabra12 palabra13 palabra14 palabra15 palabra16 palabra17 palabra18 palabra19 palabra20 palabra21 palabra22 palabra23 palabra24 palabra25 palabra26 palabra27 palabra28 palabra29 palabra30 palabra31 palabra32 palabra33 palabra34 palabra35 palabra36 palabra37 palabra38 palabra39 palabra40 palabra41 palabra42 palabra43 palabra44 palabra45 palabra46 palabra47 palabra48 palabra49 palabra50 palabra51 palabra52 palabra53 palabra54 palabra55 palabra56 palabra57 palabra58 palabra59 palabra60 palabra61 palabra62 palabra63 palabra64 palabra65 palabra66 palabra67 palabra68 palabra69 palabra70 palabra71 palabra72 palabra73 palabra74 palabra75 palabra76 palabra77 palabra78 palabra79 palabra80 palabra81 palabra82 palabra83 palabra84 palabra85 palabra86 palabra87 palabra88 palabra89 palabra90 palabra91 palabra92 palabra93 palabra94 palabra95 palabra96 palabra97 palabra98 palabra99 palabra100 palabra101 palabra102 palabra103 palabra104 palabra105 palabra106 palabra107 palabra108 palabra109 palabra110 palabra111 palabra112 palabra113 palabra114 palabra115 palabra116 palabra117 palabra118 palabra119.", sections: [{ id: "s1", title: "Plan de enfriamiento", content: "Texto previo. La cifra de 97 % no tiene fuente. Texto posterior." }] },
  };

  it("el primer clic no guarda: muestra resumen y el diff con el título de la sección, abierto", () => {
    const fetchMock = echoFetch(article); vi.stubGlobal("fetch", fetchMock);
    render(<ArticleEditModal article={article} onClose={vi.fn()} onSaved={vi.fn()} />);
    accept();
    expect(fetchMock).not.toHaveBeenCalled();
    const preview = screen.getByRole("region", { name: "Resumen previo al guardado" });
    expect(within(preview).getByText(/Se cambiarán 1 frases · Se borrarán 0 frases \(2 palabras\)/)).toBeTruthy();
    const title = within(preview).getByText("Sección 1: Plan de enfriamiento");
    expect((title.closest("details") as HTMLDetailsElement).open).toBe(true);
    expect(preview.textContent).not.toMatch(/PATCH|content\.sections/);
  });

  it("solo «Guardar N cambios» guarda, y después queda el bloque «Último guardado» con el enlace", async () => {
    const fetchMock = echoFetch(article); vi.stubGlobal("fetch", fetchMock);
    render(<ArticleEditModal article={article} onClose={vi.fn()} onSaved={vi.fn()} />);
    accept();
    fireEvent.click(saveButton());
    expect(await screen.findByText("Guardado en PostgreSQL.")).toBeTruthy();
    expect(fetchMock).toHaveBeenCalledOnce();
    const last = screen.getByRole("region", { name: "Último guardado" });
    expect(last).toHaveTextContent("Cambiar cifra");
    expect(last).toHaveTextContent("Sección 1: Plan de enfriamiento");
    expect(within(last).getByRole("link", { name: "Ver el artículo publicado" }).getAttribute("href")).toBe("/ia/blog/demo");
    expect(screen.getByRole("region", { name: "Resumen de Aceptar todas" })).toBeTruthy();
  });

  it("si se borra un párrafo completo pide confirmación explícita con la cifra antes de poder guardar", async () => {
    const withParagraph: EditableArticleRecord = { ...article, content: { introduction: "Primero.\n\nOxfam informó sobre Querétaro y otros datos.\n\nÚltimo.", sections: [] } };
    const fetchMock = echoFetch(withParagraph); vi.stubGlobal("fetch", fetchMock);
    render(<ArticleEditModal article={withParagraph} onClose={vi.fn()} onSaved={vi.fn()} />);
    accept();
    const preview = screen.getByRole("region", { name: "Resumen previo al guardado" });
    expect(within(preview).getByRole("alert")).toHaveTextContent(/borra un párrafo completo.*palabras/);
    expect(saveButton().disabled).toBe(true);
    fireEvent.click(within(preview).getByRole("checkbox"));
    expect(saveButton().disabled).toBe(false);
    fireEvent.click(saveButton());
    expect(await screen.findByText("Guardado en PostgreSQL.")).toBeTruthy();
    expect(fetchMock).toHaveBeenCalledOnce();
  });

  it("«Cancelar» descarta la vista previa sin guardar", () => {
    const fetchMock = echoFetch(article); vi.stubGlobal("fetch", fetchMock);
    render(<ArticleEditModal article={article} onClose={vi.fn()} onSaved={vi.fn()} />);
    accept();
    fireEvent.click(screen.getByRole("button", { name: "Cancelar" }));
    expect(screen.queryByRole("region", { name: "Resumen previo al guardado" })).toBeNull();
    expect(fetchMock).not.toHaveBeenCalled();
  });
});
