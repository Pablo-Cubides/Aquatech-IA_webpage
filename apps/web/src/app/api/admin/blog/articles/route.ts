import { NextRequest, NextResponse } from "next/server";
import { z } from "zod";
import { authorizeBlogAdmin } from "@/lib/security/blog-admin-auth";
import {
  createArticleSchema,
  describeInvalidBody,
  readBoundedJson,
} from "@/lib/schemas/blog-article.zod";
import {
  createStoredArticle,
  CreateArticleInput,
  getStoredArticlesStrict,
  slugify,
} from "@/lib/services/blog-store";
import { getStaticArticles, isManagedInRepository, REPOSITORY_MANAGED_MESSAGE } from "@/lib/blog-articles";
import { revalidateBlogSurfaces } from "@/lib/services/blog-revalidation";
import { checkCreateForPublication, describePublicationFailure } from "@/lib/services/blog-publication";

// Contrato de la consulta (docs/contracts/admin-blog-articles-api.md). Sigue siendo estricto: un parámetro desconocido o un
// valor inválido responde 400. Se toleran dos usos que los clientes externos ya tenían (ING-API-LIMIT):
//  - `status` sin distinguir mayúsculas (`scheduled` = `SCHEDULED`);
//  - `limit`: entero de 1 a 1000 que recorta la lista ya ordenada.
const articleListQuerySchema = z.object({
  portal: z.enum(["ia", "ambiental"]).optional(),
  status: z.preprocess(
    (value) => (typeof value === "string" ? value.toUpperCase() : value),
    z.enum(["ALL", "PUBLISHED", "SCHEDULED", "PAUSED", "ARCHIVED", "DRAFT"]).optional(),
  ),
  includeCode: z.enum(["true", "false"]).optional(),
  limit: z.coerce.number().int().min(1).max(1000).optional(),
}).strict();

// GET /api/admin/blog/articles
export async function GET(req: NextRequest) {
  const auth = await authorizeBlogAdmin(req);
  if (!auth.ok) return auth.response;

  const { searchParams } = new URL(req.url);
  const query = articleListQuerySchema.safeParse(Object.fromEntries(searchParams));
  if (!query.success) {
    return NextResponse.json({ error: "Parámetros de consulta inválidos." }, { status: 400 });
  }
  const { portal, status, limit } = query.data;
  // `includeCode=false` es "no": antes se leía como verdadero porque la cadena "false" no está vacía.
  const includeCode = query.data.includeCode === "true";

  try {
    // SPEC-214: una fila de la base de datos con el slug de un artículo del repositorio queda tapada; se lista la versión de código (solo lectura).
    let dynamicArticles = (await getStoredArticlesStrict()).filter((article) => !isManagedInRepository(article.portal, article.slug));

    if (portal) dynamicArticles = dynamicArticles.filter((a) => a.portal === portal);
    if (status && status !== "ALL") dynamicArticles = dynamicArticles.filter((a) => a.status === status);

    const allResults = [...dynamicArticles];
    if (includeCode) {
      const portalsToFetch: ("ia" | "ambiental")[] = portal ? [portal] : ["ia", "ambiental"];
      for (const p of portalsToFetch) {
        const staticList = getStaticArticles(p).map((a) => ({
          ...a,
          id: `code_${p}_${a.slug}`,
          portal: p,
          status: "PUBLISHED" as const,
          source: "CODE" as const,
          publishedAt: `${a.date}T12:00:00.000Z`,
          createdAt: `${a.date}T12:00:00.000Z`,
          updatedAt: `${a.date}T12:00:00.000Z`,
        }));
        allResults.push(...staticList);
      }
    }

    allResults.sort((a, b) => new Date(b.date).getTime() - new Date(a.date).getTime());
    // `total` cuenta todo lo que cumple el filtro; `articles` es el recorte a `limit` (el mismo orden de siempre).
    const articles = limit ? allResults.slice(0, limit) : allResults;
    return NextResponse.json({ success: true, total: allResults.length, returned: articles.length, articles });
  } catch (error) {
    console.error("[API Blog Articles] PostgreSQL list failed:", error);
    return NextResponse.json(
      { error: "No fue posible cargar artículos desde PostgreSQL. Intenta de nuevo más tarde." },
      { status: 503 },
    );
  }
}

// POST /api/admin/blog/articles
export async function POST(req: NextRequest) {
  const auth = await authorizeBlogAdmin(req);
  if (!auth.ok) return auth.response;

  try {
    const raw = await readBoundedJson(req);
    if (!raw.ok) {
      return NextResponse.json(
        { error: raw.status === 413 ? "Cuerpo demasiado grande" : "JSON inválido" },
        { status: raw.status },
      );
    }

    const parsed = createArticleSchema.safeParse(raw.value);
    if (!parsed.success) {
      return NextResponse.json(describeInvalidBody(parsed.error), { status: 400 });
    }
    const body = parsed.data;

    // SPEC-214: POST hace upsert por (portal, slug); un slug del repositorio no se crea ni se pisa desde el panel o la API del agente.
    const targetSlug = body.slug?.trim() ? slugify(body.slug) : slugify(body.title);
    if (isManagedInRepository(body.portal, targetSlug)) {
      return NextResponse.json({ error: REPOSITORY_MANAGED_MESSAGE, code: "repository_managed" }, { status: 409 });
    }

    const defaultCategory =
      body.portal === "ia" ? "Inteligencia Artificial" : "Gestión Ambiental";

    const input: CreateArticleInput = {
      portal: body.portal,
      title: body.title,
      slug: body.slug,
      category: body.category?.trim() || defaultCategory,
      excerpt: body.excerpt?.trim() || body.title,
      content: body.content,
      heroImage: body.heroImage,
      authorName: body.authorName,
      authorAvatar: body.authorAvatar,
      authorBio: body.authorBio,
      readTime: body.readTime,
      tags: body.tags,
      status: body.status,
      publishedAt: body.publishedAt,
      // La procedencia la fija el servidor: un cliente no puede declararse "ADMIN" ni "AGENT".
      source: auth.via === "agent" ? "AGENT" : "ADMIN",
    };

    // SEC-004b: un artículo que va a quedar visible (PUBLISHED/SCHEDULED) cumple el mismo contrato
    // que los de código; los borradores siguen siendo laxos.
    const publication = checkCreateForPublication(input);
    if (!publication.ok) {
      return NextResponse.json(describePublicationFailure(publication.issues), { status: 400 });
    }

    const created = await createStoredArticle(input);

    // Instant cache invalidation: página, índice, sitemap, llms.txt, llms-full.txt y .md.
    revalidateBlogSurfaces(created);

    return NextResponse.json(

      {
        success: true,
        message: "Artículo recibido y guardado con éxito.",
        article: created,
        previewUrl: `/${created.portal}/blog/${created.slug}`,
      },
      { status: 201 }
    );
  } catch (error: unknown) {
    const message = error instanceof Error ? error.message : "Error interno al procesar el artículo.";
    console.error("[API Blog Articles] Error creating article:", error);
    return NextResponse.json(
      { error: message },
      { status: 500 }
    );
  }
}
