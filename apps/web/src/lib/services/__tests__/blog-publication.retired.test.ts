import { describe, expect, it } from "vitest";
import { checkCreateForPublication, checkPatchForPublication } from "../blog-publication";
import type { StoredBlogArticle } from "../blog-store";

// Un slug retirado no se puede publicar ni reanudar desde el panel (SPEC-213 T024, AUD-001).
const retired = "como-implementar-ia-en-una-empresa";
const existing = (status: string, slug = retired) =>
  ({ id: "1", portal: "ia", slug, status, title: "T", category: "C", date: "2026-03-01", readTime: 3, excerpt: "e", heroImage: "/x.jpg", author: { name: "A", avatar: "/a.png" }, content: { introduction: "i", sections: [] }, tags: ["a", "b", "c"] }) as unknown as StoredBlogArticle;

describe("publicar o reanudar un slug retirado", () => {
  it("reanudar (PAUSED → PUBLISHED) se rechaza con el motivo y el destino", () => {
    const check = checkPatchForPublication(existing("PAUSED"), { status: "PUBLISHED" });
    expect(check.ok).toBe(false);
    if (!check.ok) expect(check.issues[0]).toMatch(/retirado.*guia-practica-implementacion-ia-empresas/);
  });

  it("crear uno nuevo con ese slug en estado de publicación se rechaza", () => {
    const check = checkCreateForPublication({ portal: "ia", title: "Otro", slug: retired, excerpt: "e", content: { introduction: "i", sections: [] }, status: "PUBLISHED" } as never);
    expect(check.ok).toBe(false);
  });

  it("guardarlo como borrador o pausado sigue permitido", () => {
    expect(checkPatchForPublication(existing("PAUSED"), { title: "Nuevo título" }).ok).toBe(true);
    expect(checkCreateForPublication({ portal: "ia", title: "Otro", slug: retired, excerpt: "e", content: { introduction: "i", sections: [] }, status: "DRAFT" } as never).ok).toBe(true);
  });

  it("un artículo normal no se ve afectado por la regla", () => {
    const check = checkPatchForPublication(existing("PAUSED", "articulo-normal"), { status: "PUBLISHED" });
    if (!check.ok) expect(check.issues.join(" ")).not.toMatch(/retirado/);
  });
});
