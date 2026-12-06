import { render, screen } from "@testing-library/react";
import { afterEach, describe, expect, it, vi } from "vitest";
import ArticleEditModal, { type EditableArticleRecord } from "./ArticleEditModal";

afterEach(() => { vi.restoreAllMocks(); vi.unstubAllGlobals(); });

// Incidente del 5-dic-2026 (SPEC-213, T021): la guía de agentes está retirada; el panel no ofrece sus propuestas.
describe("ArticleEditModal con la guía de agentes retirada", () => {
  const article: EditableArticleRecord = {
    id: "db-agents", portal: "ia", slug: "agentes-de-inteligencia-artificial-para-negocios", title: "Agentes", excerpt: "Resumen",
    content: { introduction: "Introducción", sections: [{ id: "fase-2", title: "Fase 2", content: "### Fase 2: Gobernanza\nEl protocolo MCP conecta agentes con herramientas." }] },
  };

  it("muestra el aviso de guía retirada y no ofrece propuestas ni «Aceptar todas y guardar»", () => {
    vi.stubGlobal("fetch", vi.fn());
    render(<ArticleEditModal article={article} onClose={vi.fn()} onSaved={vi.fn()} />);
    expect(screen.getByRole("note", { name: "Guía retirada" })).toHaveTextContent("Aceptar todas y guardar");
    expect(screen.queryByRole("button", { name: "Aceptar todas y guardar" })).toBeNull();
    expect(screen.queryByRole("button", { name: "Buscar fragmento en el original" })).toBeNull();
  });
});
