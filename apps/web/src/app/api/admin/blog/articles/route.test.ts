import { beforeEach, describe, expect, it, vi } from "vitest";
import { NextRequest } from "next/server";

const { authorizeMock, createMock, updateMock, deleteMock, getStoredMock, getStoredStrictMock, getStaticArticlesMock, managedSlugs } = vi.hoisted(() => ({
  managedSlugs: new Set<string>(),
  deleteMock: vi.fn(),
  getStoredMock: vi.fn(),
  authorizeMock: vi.fn(),
  createMock: vi.fn(),
  updateMock: vi.fn(),
  getStoredStrictMock: vi.fn(),
  getStaticArticlesMock: vi.fn(),
}));

vi.mock("next/cache", () => ({ revalidatePath: vi.fn() }));
vi.mock("@/lib/security/blog-admin-auth", () => ({ authorizeBlogAdmin: authorizeMock }));
vi.mock("@/lib/blog-articles", () => ({
  getAllArticles: vi.fn(),
  getStaticArticles: getStaticArticlesMock,
  isManagedInRepository: (portal: string, slug: string) => managedSlugs.has(`${portal}/${slug}`),
  REPOSITORY_MANAGED_MESSAGE: "Este artículo se gestiona en el repositorio",
}));
vi.mock("@ia-next/database", () => ({ prisma: {} }));
// Las funciones puras del store (valores por defecto, markdown, estado) son las reales: la validación
// de publicación (SEC-004b) las usa. Solo se sustituyen las que tocan la base de datos.
vi.mock("@/lib/services/blog-store", async (importOriginal) => ({
  ...(await importOriginal<typeof import("@/lib/services/blog-store")>()),
  createStoredArticle: createMock,
  getStoredArticles: getStoredMock,
  getStoredArticlesStrict: getStoredStrictMock,
  updateStoredArticle: updateMock,
  deleteStoredArticle: deleteMock,
}));

import { updateArticleSchema } from "@/lib/schemas/blog-article.zod";
import { DELETE, PATCH } from "./[id]/route";
import { GET, POST } from "./route";

const req = (method: string, body: unknown, raw = false) =>
  new NextRequest("http://localhost/api/admin/blog/articles", {
    method,
    headers: { "content-type": "application/json" },
    body: raw ? (body as string) : JSON.stringify(body),
  });

const ctx = (id: string) => ({ params: Promise.resolve({ id }) });

// Cumple blogArticleSchema una vez aplicados los valores por defecto del servidor (SEC-004b):
// publicar exige el mismo contrato que los artículos de código.
const validPost = {
  portal: "ia",
  title: "Un artículo de prueba para la API de administración",
  excerpt: "Extracto de prueba con la longitud mínima que exige el contrato.",
  content: {
    introduction: "Introducción de prueba suficientemente larga para cumplir el mínimo de cien caracteres del contrato canónico de artículos.",
    sections: [
      { id: "primera", title: "Primera sección", content: "Contenido de la primera sección con más de cincuenta caracteres de texto." },
    ],
  },
  tags: ["a", "b", "c"],
};

const existingArticle = {
  id: "abc123",
  ...validPost,
  slug: "articulo-prueba",
  category: "Inteligencia Artificial",
  date: "2025-01-01",
  readTime: 1,
  heroImage: "/images/portal-ia/blog/llm-transformers-architecture.jpg",
  author: { name: "Pablo", avatar: "/a.png", bio: "bio" },
  status: "DRAFT",
  source: "ADMIN",
  publishedAt: "2025-01-01T00:00:00.000Z",
  createdAt: "2025-01-01T00:00:00.000Z",
  updatedAt: "2025-01-01T00:00:00.000Z",
};

describe("POST /api/admin/blog/articles", () => {
  beforeEach(() => {
    vi.clearAllMocks();
    authorizeMock.mockResolvedValue({ ok: true, via: "session" });
    getStoredStrictMock.mockResolvedValue([existingArticle]);
    createMock.mockResolvedValue({ portal: "ia", slug: "un-articulo" });
  });

  it("crea con un cuerpo válido y la procedencia la fija el servidor", async () => {
    const response = await POST(req("POST", { ...validPost, source: "AGENT" }));

    expect(response.status).toBe(201);
    expect(createMock.mock.calls[0][0].source).toBe("ADMIN"); // sesión => ADMIN, aunque el cliente diga AGENT
  });

  it("un Bearer de agente queda como AGENT", async () => {
    authorizeMock.mockResolvedValue({ ok: true, via: "agent" });
    await POST(req("POST", { ...validPost, source: "ADMIN" }));
    expect(createMock.mock.calls[0][0].source).toBe("AGENT");
  });

  it("acepta el cuerpo que envía hoy la UI de administración (excerpt y category vacíos)", async () => {
    const response = await POST(
      req("POST", { ...validPost, category: "", excerpt: "", status: "PUBLISHED", source: "ADMIN" }),
    );
    expect(response.status).toBe(201);
    expect(createMock.mock.calls[0][0].excerpt).toBe(validPost.title);
  });

  it("rechaza claves desconocidas con 400 y las nombra", async () => {
    const response = await POST(req("POST", { ...validPost, id: "x", createdAt: "2020-01-01", password: "p" }));
    const body = await response.json();

    expect(response.status).toBe(400);
    expect(body.rejectedKeys).toEqual(expect.arrayContaining(["id", "createdAt", "password"]));
    expect(createMock).not.toHaveBeenCalled();
  });

  it.each([
    ["heroImage javascript:", { heroImage: "javascript:alert(1)" }],
    ["heroImage data:", { heroImage: "data:text/html,x" }],
    ["heroImage //host", { heroImage: "//evil.example/x.png" }],
    ["portal inválido", { portal: "otro" }],
    ["slug con mayúsculas y espacios", { slug: "Mi Slug" }],
    ["demasiadas etiquetas", { tags: Array.from({ length: 8 }, (_, i) => `t${i}`) }],
    ["fecha inválida", { publishedAt: "no-es-fecha" }],
    ["título vacío", { title: "   " }],
    ["contenido gigante", { content: "x".repeat(200_001) }],
    ["sección sin id", { content: { introduction: "i", sections: [{ title: "t", content: "c" }] } }],
  ])("rechaza %s", async (_label, patch) => {
    const response = await POST(req("POST", { ...validPost, ...patch }));
    expect(response.status).toBe(400);
    expect(createMock).not.toHaveBeenCalled();
  });

  it("rechaza JSON inválido (400) y cuerpos enormes (413)", async () => {
    expect((await POST(req("POST", "{no json", true))).status).toBe(400);
    expect((await POST(req("POST", JSON.stringify({ ...validPost, pad: "y".repeat(310_000) }), true))).status).toBe(413);
  });

  it("no hace nada sin autorización", async () => {
    authorizeMock.mockResolvedValue({ ok: false, response: new Response("no", { status: 401 }) });
    expect((await POST(req("POST", validPost))).status).toBe(401);
    expect(createMock).not.toHaveBeenCalled();
  });
});

describe("PATCH /api/admin/blog/articles/[id]", () => {
  beforeEach(() => {
    vi.clearAllMocks();
    authorizeMock.mockResolvedValue({ ok: true, via: "session" });
    getStoredStrictMock.mockResolvedValue([existingArticle]);
    updateMock.mockResolvedValue({ portal: "ia", slug: "x" });
  });

  it("la UI actual (solo status) sigue funcionando", async () => {
    const response = await PATCH(req("PATCH", { status: "PAUSED" }), ctx("abc123"));
    expect(response.status).toBe(200);
    expect(updateMock).toHaveBeenCalledWith("abc123", { status: "PAUSED" });
  });

  it.each(["id", "createdAt", "updatedAt", "source", "authorName", "foo"])(
    "rechaza la clave %s con 400 y la nombra (asignación masiva cerrada)",
    async (key) => {
      const response = await PATCH(req("PATCH", { status: "PAUSED", [key]: "x" }), ctx("abc123"));
      const body = await response.json();

      expect(response.status).toBe(400);
      expect(body.rejectedKeys).toContain(key);
      expect(updateMock).not.toHaveBeenCalled();
    },
  );

  it("rechaza un update vacío, un id con formato inválido y valores peligrosos", async () => {
    expect((await PATCH(req("PATCH", {}), ctx("abc123"))).status).toBe(400);
    expect((await PATCH(req("PATCH", { status: "PAUSED" }), ctx("../x"))).status).toBe(400);
    expect((await PATCH(req("PATCH", { heroImage: "javascript:alert(1)" }), ctx("abc123"))).status).toBe(400);
    expect(updateMock).not.toHaveBeenCalled();
  });

  it("acepta los campos de la lista blanca", async () => {
    const body = {
      title: "Nuevo título",
      tags: ["a"],
      author: { name: "Ana", avatar: "/images/a.png", bio: "b" },
      nextArticle: { slug: "otro", title: "Otro" },
    };
    expect((await PATCH(req("PATCH", body), ctx("abc123"))).status).toBe(200);
  });

  it("rechaza actualizar artículos CODE aunque se invoque el endpoint directamente", async () => {
    getStoredStrictMock.mockResolvedValue([{ ...existingArticle, source: "CODE" }]);
    const response = await PATCH(req("PATCH", { title: "Cambio" }), ctx("abc123"));
    expect(response.status).toBe(400);
    expect(updateMock).not.toHaveBeenCalled();
  });

  describe("reanudar un artículo pausado con menos de 3 etiquetas (SPEC-213 T018)", () => {
    const paused = { ...existingArticle, status: "PAUSED", tags: ["fundamentos-inteligencia-artificial", "IA"] };

    it("rechaza publicar con 2 etiquetas, nombra tags y no relaja el contrato", async () => {
      getStoredStrictMock.mockResolvedValue([paused]);
      const response = await PATCH(req("PATCH", { status: "PUBLISHED" }), ctx("abc123"));
      const body = await response.json();
      expect(response.status).toBe(400);
      expect(body.contract).toBe("blogArticleSchema");
      expect(body.issues.join(" ")).toMatch(/tags/);
      expect(updateMock).not.toHaveBeenCalled();
    });

    it("guarda un PATCH con solo tags y después deja reanudar", async () => {
      getStoredStrictMock.mockResolvedValue([paused]);
      const tags = ["fundamentos-inteligencia-artificial", "IA", "agua", "sostenibilidad"];
      const saved = await PATCH(req("PATCH", { tags }), ctx("abc123"));
      expect(saved.status).toBe(200);
      expect(updateMock).toHaveBeenCalledWith("abc123", { tags });
      getStoredStrictMock.mockResolvedValue([{ ...paused, tags }]);
      const resumed = await PATCH(req("PATCH", { status: "PUBLISHED" }), ctx("abc123"));
      expect(resumed.status).toBe(200);
      expect(updateMock).toHaveBeenLastCalledWith("abc123", { status: "PUBLISHED" });
    });

    it("rechaza más de 7 etiquetas y etiquetas largas o vacías", async () => {
      getStoredStrictMock.mockResolvedValue([paused]);
      expect((await PATCH(req("PATCH", { tags: ["a", "b", "c", "d", "e", "f", "g", "h"] }), ctx("abc123"))).status).toBe(400);
      expect((await PATCH(req("PATCH", { tags: ["x".repeat(41)] }), ctx("abc123"))).status).toBe(400);
      expect((await PATCH(req("PATCH", { tags: [" "] }), ctx("abc123"))).status).toBe(400);
    });
  });

  describe("contenido heredado que el cliente no tocó (SPEC-213 T016)", () => {
    const section = existingArticle.content.sections[0];
    // Forma guardada que el esquema cerrado de hoy no aceptaría: clave extra en la raíz y en la sección,
    // id de 90 caracteres y una imagen con http plano.
    const legacy = {
      ...existingArticle.content,
      faqs: [{ question: "¿Qué?" }],
      sections: [{ ...section, id: "s".repeat(90), customMetadata: { keep: true }, image: "http://example.com/a.png" }],
    };
    const stored = { ...existingArticle, content: legacy };

    it("rechaza el contenido heredado en un PATCH sin tolerancia de referencia (control)", () => {
      expect(updateArticleSchema.safeParse({ content: legacy }).success).toBe(false);
    });

    it("guarda cuando lo rechazado ya estaba guardado idéntico y solo cambió el texto", async () => {
      getStoredStrictMock.mockResolvedValue([stored]);
      const edited = { ...legacy, sections: [{ ...legacy.sections[0], content: "Texto corregido de la sección con más de cincuenta caracteres de longitud." }] };
      const response = await PATCH(req("PATCH", { content: edited }), ctx("abc123"));
      expect(response.status).toBe(200);
      expect(updateMock).toHaveBeenCalledWith("abc123", { content: edited });
    });

    it("sigue rechazando una clave nueva, un valor heredado modificado y claves fuera de content", async () => {
      getStoredStrictMock.mockResolvedValue([stored]);
      const withNewKey = { ...legacy, sections: [{ ...legacy.sections[0], nueva: "x" }] };
      const newKey = await PATCH(req("PATCH", { content: withNewKey }), ctx("abc123"));
      expect(newKey.status).toBe(400);
      expect((await newKey.json()).rejectedKeys).toContain("nueva");
      const changedLegacy = { ...legacy, sections: [{ ...legacy.sections[0], customMetadata: { keep: false } }] };
      expect((await PATCH(req("PATCH", { content: changedLegacy }), ctx("abc123"))).status).toBe(400);
      const outside = await PATCH(req("PATCH", { content: legacy, foo: "x" }), ctx("abc123"));
      expect(outside.status).toBe(400);
      expect(updateMock).not.toHaveBeenCalled();
    });

    it("el 400 nombra la ruta y la causa para que el panel pueda mostrarlas", async () => {
      const response = await PATCH(req("PATCH", { content: legacy }), ctx("abc123"));
      const body = await response.json();
      expect(response.status).toBe(400);
      expect(body.rejectedKeys).toEqual(expect.arrayContaining(["faqs", "customMetadata"]));
      expect(body.issues.join(" ")).toContain("content.sections.0.id");
    });
  });

  it("devuelve 503 si PostgreSQL falla y no anuncia un guardado local", async () => {
    updateMock.mockRejectedValue(new Error("database unavailable"));
    const response = await PATCH(req("PATCH", { status: "PAUSED" }), ctx("abc123"));
    const body = await response.json();
    expect(response.status).toBe(503);
    expect(body.error).toContain("No se pudo confirmar el guardado");
  });
});

describe("GET /api/admin/blog/articles", () => {
  beforeEach(() => {
    vi.clearAllMocks();
    authorizeMock.mockResolvedValue({ ok: true, via: "session" });
  });

  it("incluye artículos CODE cuando includeCode=true sin duplicar slugs dinámicos", async () => {
    getStoredStrictMock.mockResolvedValue([existingArticle]);
    getStaticArticlesMock.mockReturnValue([{
      ...validPost,
      title: "Artículo CODE de prueba",
      slug: "articulo-code",
      category: "Inteligencia Artificial",
      date: "2025-02-01",
      readTime: 2,
      heroImage: "/images/code.png",
      author: { name: "Autora", avatar: "/a.png", bio: "bio" },
    }]);

    const response = await GET(new NextRequest("http://localhost/api/admin/blog/articles?portal=ia&includeCode=true"));
    const body = await response.json();

    expect(response.status).toBe(200);
    expect(body.articles).toEqual(expect.arrayContaining([
      expect.objectContaining({ id: "code_ia_articulo-code", source: "CODE", status: "PUBLISHED" }),
      expect.objectContaining({ id: "abc123", source: "ADMIN" }),
    ]));
    expect(getStaticArticlesMock).toHaveBeenCalledWith("ia");
  });

  describe("consulta tolerante a limit y a status en minúsculas (ING-API-LIMIT)", () => {
    const row = (slug: string, date: string, status: string) => ({ ...existingArticle, id: slug, slug, date, status });
    const list = (query: string) => GET(new NextRequest(`http://localhost/api/admin/blog/articles${query}`));

    beforeEach(() => {
      getStoredStrictMock.mockResolvedValue([
        row("a-viejo", "2025-01-01", "PUBLISHED"),
        row("b-medio", "2025-02-01", "SCHEDULED"),
        row("c-nuevo", "2025-03-01", "PUBLISHED"),
        row("d-programado", "2025-04-01", "SCHEDULED"),
      ]);
      getStaticArticlesMock.mockReturnValue([]);
    });

    it("limit recorta la lista ya ordenada (la misma de siempre) e informa total y returned", async () => {
      const full = await (await list("")).json();
      const response = await list("?limit=2");
      const body = await response.json();
      expect(response.status).toBe(200);
      expect(body.articles.map((a: { slug: string }) => a.slug)).toEqual(["d-programado", "c-nuevo"]);
      expect(body.articles).toEqual(full.articles.slice(0, 2));
      expect(body.total).toBe(4);
      expect(body.returned).toBe(2);
    });

    it("un limit mayor que la lista devuelve todo; 500 y 1000 son válidos", async () => {
      for (const limit of ["500", "1000"]) {
        const body = await (await list(`?limit=${limit}`)).json();
        expect(body.articles).toHaveLength(4);
        expect(body.returned).toBe(4);
      }
    });

    it("limit se aplica después de los filtros", async () => {
      const body = await (await list("?status=PUBLISHED&limit=1")).json();
      expect(body.articles.map((a: { slug: string }) => a.slug)).toEqual(["c-nuevo"]);
      expect(body.total).toBe(2);
    });

    it("status acepta minúsculas y mezcla: scheduled = SCHEDULED", async () => {
      for (const status of ["scheduled", "Scheduled", "SCHEDULED"]) {
        const response = await list(`?status=${status}`);
        expect(response.status).toBe(200);
        expect((await response.json()).articles.map((a: { slug: string }) => a.slug)).toEqual(["d-programado", "b-medio"]);
      }
      expect((await (await list("?status=all")).json()).articles).toHaveLength(4);
    });

    it("sigue rechazando con 400 un parámetro desconocido", async () => {
      for (const query of ["?foo=1", "?limit=5&offset=10", "?Limit=5", "?includecode=true"]) {
        const response = await list(query);
        expect(response.status, query).toBe(400);
        expect((await response.json()).error).toBe("Parámetros de consulta inválidos.");
      }
    });

    it("sigue rechazando con 400 un valor inválido", async () => {
      for (const query of ["?limit=0", "?limit=-1", "?limit=1001", "?limit=abc", "?limit=", "?limit=2.5", "?status=borrador", "?status=", "?portal=IA"]) {
        expect((await list(query)).status, query).toBe(400);
      }
    });

    it("includeCode=false ya no incluye los artículos del repositorio", async () => {
      getStaticArticlesMock.mockReturnValue([{ ...validPost, slug: "articulo-code", date: "2025-05-01" }]);
      const off = await (await list("?includeCode=false")).json();
      expect(off.articles.some((a: { source: string }) => a.source === "CODE")).toBe(false);
      const on = await (await list("?includeCode=true")).json();
      expect(on.articles.some((a: { source: string }) => a.source === "CODE")).toBe(true);
    });
  });

  it("informa si falla la base en vez de presentar artículos de respaldo como lista completa", async () => {
    getStoredStrictMock.mockRejectedValue(new Error("database unavailable"));
    const response = await GET(new NextRequest("http://localhost/api/admin/blog/articles?includeCode=true"));
    expect(response.status).toBe(503);
    expect((await response.json()).error).toContain("desde PostgreSQL");
  });
});

// SPEC-214: el repositorio manda. Un slug del registro de código no se edita, publica, reanuda ni crea desde el panel o la API.
describe("artículos que se gestionan en el repositorio (SPEC-214)", () => {
  const paused = { ...existingArticle, status: "PAUSED", source: "ADMIN" };

  beforeEach(() => {
    vi.clearAllMocks();
    managedSlugs.clear();
    managedSlugs.add("ia/articulo-prueba");
    authorizeMock.mockResolvedValue({ ok: true, via: "session" });
    getStoredStrictMock.mockResolvedValue([paused]);
    createMock.mockResolvedValue({ portal: "ia", slug: "otro" });
  });

  it("PATCH para reanudar, publicar o editar la fila de un slug del repositorio se rechaza con el motivo y no guarda", async () => {
    for (const body of [{ status: "PUBLISHED" }, { title: "Un título nuevo para el artículo" }, { tags: ["a", "b", "c"] }]) {
      const response = await PATCH(req("PATCH", body), ctx("abc123"));
      expect(response.status).toBe(409);
      const json = await response.json();
      expect(json.error).toContain("se gestiona en el repositorio");
      expect(json.code).toBe("repository_managed");
    }
    expect(updateMock).not.toHaveBeenCalled();
  });

  it("PATCH que renombra otro artículo al slug de uno del repositorio se rechaza", async () => {
    getStoredStrictMock.mockResolvedValue([{ ...paused, id: "zzz", slug: "borrador-nuevo" }]);
    const response = await PATCH(req("PATCH", { slug: "articulo-prueba" }), ctx("zzz"));
    expect(response.status).toBe(409);
    expect(updateMock).not.toHaveBeenCalled();
  });

  it("PATCH sobre un borrador que NO está en el repositorio sigue funcionando", async () => {
    managedSlugs.clear();
    updateMock.mockResolvedValue({ ...paused, title: "Un título nuevo para el artículo" });
    const response = await PATCH(req("PATCH", { title: "Un título nuevo para el artículo" }), ctx("abc123"));
    expect(response.status).toBe(200);
    expect(updateMock).toHaveBeenCalled();
  });

  it("POST con el slug de un artículo del repositorio se rechaza (el POST hace upsert y lo pisaría)", async () => {
    const response = await POST(req("POST", { ...validPost, slug: "articulo-prueba" }));
    expect(response.status).toBe(409);
    expect((await response.json()).error).toContain("se gestiona en el repositorio");
    expect(createMock).not.toHaveBeenCalled();
  });

  it("POST sin slug lo deriva del título: si coincide con uno del repositorio también se rechaza", async () => {
    managedSlugs.add("ia/un-articulo-de-prueba-para-la-api-de-administracion");
    const response = await POST(req("POST", validPost));
    expect(response.status).toBe(409);
    expect(createMock).not.toHaveBeenCalled();
  });

  it("POST de un artículo nuevo sigue creando borradores", async () => {
    const response = await POST(req("POST", { ...validPost, slug: "borrador-nuevo" }));
    expect(response.status).toBe(201);
    expect(createMock).toHaveBeenCalledTimes(1);
  });

  it("GET oculta la fila de la base de datos tapada por el código y lista la versión del repositorio (source CODE)", async () => {
    getStaticArticlesMock.mockReturnValue([{
      ...validPost,
      title: "Versión del repositorio",
      slug: "articulo-prueba",
      category: "Inteligencia Artificial",
      date: "2025-02-01",
      readTime: 2,
      heroImage: "/images/code.png",
      author: { name: "Autora", avatar: "/a.png", bio: "bio" },
    }]);
    const response = await GET(new NextRequest("http://localhost/api/admin/blog/articles?portal=ia&includeCode=true"));
    const { articles } = await response.json();
    const withSlug = articles.filter((article: { slug: string }) => article.slug === "articulo-prueba");
    expect(withSlug).toHaveLength(1);
    expect(withSlug[0]).toMatchObject({ source: "CODE", id: "code_ia_articulo-prueba", title: "Versión del repositorio" });
  });
});

// A5 (plan de cierre 2026): un artículo del repositorio no se borra desde la API, igual que no se edita.
describe("DELETE /api/admin/blog/articles/[id]: artículos del repositorio (SPEC-214, A5)", () => {
  const del = (id: string) => DELETE(new NextRequest("http://localhost/api/admin/blog/articles/" + id, { method: "DELETE" }), ctx(id));

  beforeEach(() => {
    vi.clearAllMocks();
    managedSlugs.clear();
    authorizeMock.mockResolvedValue({ ok: true, via: "session" });
    getStoredMock.mockResolvedValue([existingArticle]);
    deleteMock.mockResolvedValue(true);
  });

  it("la versión de código (id code_…) responde 409 y no toca la base de datos", async () => {
    const response = await del("code_ia_articulo-prueba");
    expect(response.status).toBe(409);
    expect((await response.json()).code).toBe("repository_managed");
    expect(deleteMock).not.toHaveBeenCalled();
    expect(getStoredMock).not.toHaveBeenCalled();
  });

  it("una fila de la base de datos cuyo slug vive en el repositorio responde 409 y no se borra", async () => {
    managedSlugs.add("ia/articulo-prueba");
    const response = await del("abc123");
    expect(response.status).toBe(409);
    expect((await response.json()).error).toBe("Este artículo se gestiona en el repositorio");
    expect(deleteMock).not.toHaveBeenCalled();
  });

  it("un borrador que solo vive en la base de datos se sigue pudiendo borrar", async () => {
    const response = await del("abc123");
    expect(response.status).toBe(200);
    expect(deleteMock).toHaveBeenCalledWith("abc123");
  });

  it("un id inexistente sigue dando 404", async () => {
    deleteMock.mockResolvedValue(false);
    expect((await del("no-existe")).status).toBe(404);
  });

  it("sin credenciales no llega a mirar nada", async () => {
    authorizeMock.mockResolvedValue({ ok: false, response: new Response(null, { status: 401 }) });
    expect((await del("code_ia_x")).status).toBe(401);
    expect(deleteMock).not.toHaveBeenCalled();
  });
});
