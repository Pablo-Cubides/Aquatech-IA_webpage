import { NextRequest, NextResponse } from "next/server";
import { authorizeBlogAdmin } from "@/lib/security/blog-admin-auth";
import {
  articleIdSchema,
  describeInvalidBody,
  parseUpdateBody,
  readBoundedJson,
  updateArticleSchema,
} from "@/lib/schemas/blog-article.zod";
import {
  getStoredArticles,
  getStoredArticlesStrict,
  updateStoredArticle,
  deleteStoredArticle,
} from "@/lib/services/blog-store";
import { revalidateBlogSurfaces } from "@/lib/services/blog-revalidation";
import { checkPatchForPublication, describePublicationFailure } from "@/lib/services/blog-publication";
import { isManagedInRepository, REPOSITORY_MANAGED_MESSAGE } from "@/lib/blog-articles";

// PATCH /api/admin/blog/articles/[id]
export async function PATCH(
  req: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
  const auth = await authorizeBlogAdmin(req);
  if (!auth.ok) return auth.response;

  const parsedId = articleIdSchema.safeParse((await params).id);
  if (!parsedId.success) {
    return NextResponse.json({ error: "ID inválido" }, { status: 400 });
  }
  const id = parsedId.data;

  try {
    const raw = await readBoundedJson(req);
    if (!raw.ok) {
      return NextResponse.json(
        { error: raw.status === 413 ? "Cuerpo demasiado grande" : "JSON inválido" },
        { status: raw.status },
      );
    }

    // Esquema cerrado: id, createdAt, updatedAt y source no se aceptan (400 con las claves rechazadas).
    // Único matiz: un problema dentro de `content` que ya está guardado tal cual (dato heredado que el
    // cliente no tocó) no impide guardar el resto; una clave o un valor nuevo sigue siendo 400.
    let parsed = updateArticleSchema.safeParse(raw.value);
    let stored: Awaited<ReturnType<typeof getStoredArticlesStrict>> | undefined;
    if (!parsed.success && parsed.error.issues.every((issue) => issue.path[0] === "content")) {
      stored = await getStoredArticlesStrict();
      const lenient = parseUpdateBody(raw.value, stored.find((article) => article.id === id));
      if (lenient.success) parsed = lenient;
    }
    if (!parsed.success) {
      return NextResponse.json(describeInvalidBody(parsed.error), { status: 400 });
    }

    // La edición administrativa opera sobre la fila real de PostgreSQL: no valida ni guarda una copia degradada.
    const existing = (stored ?? (await getStoredArticlesStrict())).find((article) => article.id === id);
    if (!existing) {
      return NextResponse.json({ error: "No se encontró el artículo dinámico en PostgreSQL." }, { status: 404 });
    }
    if (existing.source === "CODE") {
      return NextResponse.json({ error: "Los artículos de código son de solo lectura." }, { status: 400 });
    }
    // SPEC-214: ni editar, ni publicar, ni reanudar, ni pausar un artículo cuyo slug vive en el repositorio (aunque aún exista su fila en la base de datos), ni renombrar otro a ese slug.
    const newSlug = typeof parsed.data.slug === "string" ? parsed.data.slug : undefined;
    const newPortal = parsed.data.portal ?? existing.portal;
    if (isManagedInRepository(existing.portal, existing.slug) || (newSlug && isManagedInRepository(newPortal, newSlug))) {
      return NextResponse.json({ error: REPOSITORY_MANAGED_MESSAGE, code: "repository_managed" }, { status: 409 });
    }

    // SEC-004b: el resultado de un PATCH que deja el artículo visible cumple el contrato canónico.
    const publication = checkPatchForPublication(existing, parsed.data);
    if (!publication.ok) {
      return NextResponse.json(describePublicationFailure(publication.issues), { status: 400 });
    }

    const updated = await updateStoredArticle(id, parsed.data);

    if (!updated) {
      return NextResponse.json(
        { error: `No se encontró el artículo con ID ${id} o es un artículo fijo de código.` },
        { status: 404 }
      );
    }

    // Instant cache invalidation: página, índice, sitemap, llms.txt, llms-full.txt y .md. Si cambió el slug
    // o el portal, también las rutas anteriores (la vieja debe dejar de servir el artículo).
    revalidateBlogSurfaces(existing, updated);

    return NextResponse.json({
      success: true,
      message: "Artículo actualizado correctamente.",
      article: updated,
    });
  } catch (error: unknown) {
    console.error("[API Blog Articles] PostgreSQL update failed:", error);
    return NextResponse.json(
      { error: "No se pudo confirmar el guardado en PostgreSQL. Verifica el artículo antes de reintentar." },
      { status: 503 },
    );
  }
}

// DELETE /api/admin/blog/articles/[id]
export async function DELETE(
  req: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
  const auth = await authorizeBlogAdmin(req);
  if (!auth.ok) return auth.response;

  const { id } = await params;

  try {
    // SPEC-214 / A5: un artículo del repositorio no se borra desde la API ni el panel: ni su versión de código (id `code_…`,
    // que el listado muestra como solo lectura) ni una fila de la base de datos con el mismo slug (quedaría tapada, no borrada).
    if (id.startsWith("code_")) {
      return NextResponse.json({ error: REPOSITORY_MANAGED_MESSAGE, code: "repository_managed" }, { status: 409 });
    }

    const articles = await getStoredArticles();
    const target = articles.find((a) => a.id === id);
    if (target && isManagedInRepository(target.portal, target.slug)) {
      return NextResponse.json({ error: REPOSITORY_MANAGED_MESSAGE, code: "repository_managed" }, { status: 409 });
    }

    const deleted = await deleteStoredArticle(id);

    if (!deleted) {
      return NextResponse.json(
        { error: `No se encontró el artículo con ID ${id} o no se puede eliminar porque es estático.` },
        { status: 404 }
      );
    }

    // Instant cache invalidation
    if (target) revalidateBlogSurfaces(target);

    return NextResponse.json({
      success: true,
      message: "Artículo eliminado con éxito.",
    });
  } catch (error: unknown) {
    const message = error instanceof Error ? error.message : "Error al eliminar el artículo.";
    console.error("[API Blog Articles] Error deleting article:", error);
    return NextResponse.json(
      { error: message },
      { status: 500 }
    );
  }
}

