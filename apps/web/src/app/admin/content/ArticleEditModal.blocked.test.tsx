import { fireEvent, render, screen } from "@testing-library/react";
import { afterEach, describe, expect, it, vi } from "vitest";
import ArticleEditModal, { type EditableArticleRecord } from "./ArticleEditModal";

// El motor detecta que «Aceptar todas» borraría texto que ninguna propuesta señala (SPEC-213, T021).
// Aquí se fuerza ese resultado para comprobar lo que hace el panel: no guardar nada y mostrar lo que se perdería.
vi.mock("@/lib/admin/article-review-guides", async (importOriginal) => {
  const original = await importOriginal<typeof import("@/lib/admin/article-review-guides")>();
  return { ...original, ARTICLE_REVIEW_GUIDES: original.ARTICLE_REVIEW_GUIDES.map((guide) => ({ ...guide, retired: undefined })) };
});
vi.mock("@/lib/admin/article-editing", async (importOriginal) => {
  const original = await importOriginal<typeof import("@/lib/admin/article-editing")>();
  return {
    ...original,
    acceptAllReviewProposals: (record: { content: unknown }, ...rest: unknown[]) => {
      const real = (original.acceptAllReviewProposals as (...args: unknown[]) => ReturnType<typeof original.acceptAllReviewProposals>)(record, ...rest);
      // First call (describeGuideState) keeps the real result; a click on the button gets the forced loss.
      return (globalThis as { __forceLoss?: boolean }).__forceLoss ? { ...real, value: record, applied: [], lostText: ["### Fase 2: Gobernanza"] } : real;
    },
  };
});

afterEach(() => { vi.restoreAllMocks(); vi.unstubAllGlobals(); delete (globalThis as { __forceLoss?: boolean }).__forceLoss; });

describe("ArticleEditModal cuando «Aceptar todas» perdería texto", () => {
  const article: EditableArticleRecord = {
    id: "db-agents", portal: "ia", slug: "agentes-de-inteligencia-artificial-para-negocios", title: "Agentes", excerpt: "Resumen",
    content: { introduction: "Introducción", sections: [{ id: "fase-2", title: "Fase 2", content: "Texto sin relación con las propuestas." }] },
  };

  it("no guarda nada y lista lo que se habría perdido", () => {
    const fetchMock = vi.fn(); vi.stubGlobal("fetch", fetchMock);
    render(<ArticleEditModal article={article} onClose={vi.fn()} onSaved={vi.fn()} />);
    (globalThis as { __forceLoss?: boolean }).__forceLoss = true;
    fireEvent.click(screen.getByRole("button", { name: "Aceptar todas y guardar" }));
    expect(screen.getAllByRole("alert").map((node) => node.textContent).join(" ")).toContain("### Fase 2: Gobernanza");
    expect(fetchMock).not.toHaveBeenCalled();
  });
});
