import { beforeEach, describe, expect, it, vi } from "vitest";
import { NextRequest } from "next/server";

const { authorizeMock, createMock, updateMock, deleteMock, getStoredMock, getStoredStrictMock, revalidateMock } = vi.hoisted(() => ({
  authorizeMock: vi.fn(),
  createMock: vi.fn(),
  updateMock: vi.fn(),
  deleteMock: vi.fn(),
  getStoredMock: vi.fn(),
  getStoredStrictMock: vi.fn(),
  revalidateMock: vi.fn(),
}));

vi.mock("next/cache", () => ({ revalidatePath: revalidateMock }));
vi.mock("@/lib/security/blog-admin-auth", () => ({ authorizeBlogAdmin: authorizeMock }));
vi.mock("@/lib/blog-articles", () => ({ getAllArticles: vi.fn(), getStaticArticles: vi.fn().mockReturnValue([]), isManagedInRepository: () => false, REPOSITORY_MANAGED_MESSAGE: "Este artículo se gestiona en el repositorio" }));
vi.mock("@ia-next/database", () => ({ prisma: {} }));
vi.mock("@/lib/services/blog-store", async (importOriginal) => ({
  ...(await importOriginal<typeof import("@/lib/services/blog-store")>()),
  createStoredArticle: createMock,
  getStoredArticles: getStoredMock,
  getStoredArticlesStrict: getStoredStrictMock,
  updateStoredArticle: updateMock,
  deleteStoredArticle: deleteMock,
}));

import { DELETE, PATCH } from "./[id]/route";
import { POST } from "./route";

const req = (method: string, body?: unknown) =>
  new NextRequest("http://localhost/api/admin/blog/articles", {
    method,
    headers: { "content-type": "application/json" },
    body: body === undefined ? undefined : JSON.stringify(body),
  });
const ctx = (id: string) => ({ params: Promise.resolve({ id }) });

const validPost = {
  portal: "ia",
  title: "Un artículo de prueba para la API de administración",
  excerpt: "Extracto de prueba con la longitud mínima que exige el contrato.",
  content: {
    introduction: "Introducción de prueba suficientemente larga para cumplir el mínimo de cien caracteres del contrato canónico de artículos.",
    sections: [{ id: "primera", title: "Primera sección", content: "Contenido de la primera sección con más de cincuenta caracteres de texto." }],
  },
  tags: ["a", "b", "c"],
};

const stored = {
  id: "abc123",
  ...validPost,
  slug: "consumo-de-agua",
  category: "Inteligencia Artificial",
  date: "2025-01-01",
  readTime: 1,
  heroImage: "/images/portal-ia/blog/llm-transformers-architecture.jpg",
  author: { name: "Pablo", avatar: "/a.png", bio: "bio" },
  status: "PUBLISHED",
  source: "ADMIN",
  publishedAt: "2025-01-01T00:00:00.000Z",
  createdAt: "2025-01-01T00:00:00.000Z",
  updatedAt: "2025-01-01T00:00:00.000Z",
};

const revalidated = () => revalidateMock.mock.calls.map(([path]) => path as string);

/** Las superficies de indexación que dependen de qué artículos están visibles. */
// El sitemap se revalida por el destino del rewrite /sitemap.xml -> /seo/sitemap.
const INDEXING = ["/seo/sitemap", "/llms.txt", "/llms-full.txt"];

describe("revalidación al cambiar un artículo dinámico (SPEC-213 T019)", () => {
  beforeEach(() => {
    vi.clearAllMocks();
    authorizeMock.mockResolvedValue({ ok: true, via: "session" });
    getStoredStrictMock.mockResolvedValue([stored]);
    getStoredMock.mockResolvedValue([stored]);
    updateMock.mockResolvedValue({ portal: "ia", slug: "consumo-de-agua" });
    createMock.mockResolvedValue({ portal: "ia", slug: "consumo-de-agua" });
    deleteMock.mockResolvedValue(true);
  });

  it("publicar un artículo nuevo (POST) revalida página, índice, .md, sitemap, llms.txt y llms-full.txt", async () => {
    const response = await POST(req("POST", { ...validPost, status: "PUBLISHED" }));

    expect(response.status).toBe(201);
    expect(revalidated()).toEqual(
      expect.arrayContaining(["/ia/blog", "/ia/blog/consumo-de-agua", "/md/ia/consumo-de-agua", ...INDEXING]),
    );
  });

  it("reanudar (PAUSED → PUBLISHED) revalida las superficies de indexación, no solo la página", async () => {
    getStoredStrictMock.mockResolvedValue([{ ...stored, status: "PAUSED" }]);
    const response = await PATCH(req("PATCH", { status: "PUBLISHED" }), ctx("abc123"));

    expect(response.status).toBe(200);
    expect(revalidated()).toEqual(
      expect.arrayContaining(["/ia/blog", "/ia/blog/consumo-de-agua", "/md/ia/consumo-de-agua", ...INDEXING]),
    );
  });

  it("pausar (PUBLISHED → PAUSED) las revalida también: el sitemap y llms.txt deben dejar de listarlo", async () => {
    const response = await PATCH(req("PATCH", { status: "PAUSED" }), ctx("abc123"));

    expect(response.status).toBe(200);
    expect(revalidated()).toEqual(expect.arrayContaining(["/ia/blog/consumo-de-agua", "/md/ia/consumo-de-agua", ...INDEXING]));
  });

  it("editar el contenido o el título revalida las mismas rutas, una sola vez cada una", async () => {
    const response = await PATCH(req("PATCH", { title: "Un título distinto para el artículo" }), ctx("abc123"));

    expect(response.status).toBe(200);
    expect(revalidated()).toEqual(
      expect.arrayContaining(["/ia/blog", "/ia/blog/consumo-de-agua", "/md/ia/consumo-de-agua", ...INDEXING]),
    );
    expect(new Set(revalidated()).size).toBe(revalidated().length);
  });

  it("cambiar el slug revalida la ruta nueva y también la vieja, con su .md", async () => {
    updateMock.mockResolvedValue({ portal: "ia", slug: "agua-y-ia" });
    const response = await PATCH(req("PATCH", { slug: "agua-y-ia" }), ctx("abc123"));

    expect(response.status).toBe(200);
    expect(revalidated()).toEqual(
      expect.arrayContaining([
        "/ia/blog/agua-y-ia",
        "/md/ia/agua-y-ia",
        "/ia/blog/consumo-de-agua",
        "/md/ia/consumo-de-agua",
        ...INDEXING,
      ]),
    );
  });

  it("el .md se invalida por su ruta real (destino del rewrite), no por la URL pública con .md", async () => {
    await PATCH(req("PATCH", { status: "PAUSED" }), ctx("abc123"));

    expect(revalidated().some((path) => path.endsWith(".md"))).toBe(false);
    expect(revalidated()).toContain("/md/ia/consumo-de-agua");
  });

  it("eliminar revalida lo mismo", async () => {
    const response = await DELETE(req("DELETE"), ctx("abc123"));

    expect(response.status).toBe(200);
    expect(revalidated()).toEqual(
      expect.arrayContaining(["/ia/blog", "/ia/blog/consumo-de-agua", "/md/ia/consumo-de-agua", ...INDEXING]),
    );
  });

  it("no revalida nada si el guardado falla (404 o rechazo)", async () => {
    updateMock.mockResolvedValue(null);
    expect((await PATCH(req("PATCH", { status: "PAUSED" }), ctx("abc123"))).status).toBe(404);
    expect((await PATCH(req("PATCH", { foo: 1 }), ctx("abc123"))).status).toBe(400);
    deleteMock.mockResolvedValue(false);
    expect((await DELETE(req("DELETE"), ctx("abc123"))).status).toBe(404);
    expect(revalidateMock).not.toHaveBeenCalled();
  });

  describe("un fallo de revalidación nunca rompe el guardado", () => {
    beforeEach(() => {
      revalidateMock.mockImplementation(() => {
        throw new Error("Invariant: static generation store missing");
      });
      vi.spyOn(console, "warn").mockImplementation(() => undefined);
    });

    it("POST responde 201 con el artículo", async () => {
      const response = await POST(req("POST", { ...validPost, status: "PUBLISHED" }));
      expect(response.status).toBe(201);
      expect((await response.json()).success).toBe(true);
    });

    it("PATCH responde 200 con el artículo actualizado", async () => {
      const response = await PATCH(req("PATCH", { status: "PAUSED" }), ctx("abc123"));
      const body = await response.json();
      expect(response.status).toBe(200);
      expect(body.success).toBe(true);
      expect(body.article.slug).toBe("consumo-de-agua");
    });

    it("DELETE responde 200", async () => {
      const response = await DELETE(req("DELETE"), ctx("abc123"));
      expect(response.status).toBe(200);
      expect((await response.json()).success).toBe(true);
    });
  });
});
