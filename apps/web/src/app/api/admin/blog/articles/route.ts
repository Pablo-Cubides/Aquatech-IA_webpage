import { NextRequest, NextResponse } from "next/server";
import { revalidatePath } from "next/cache";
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
} from "@/lib/services/blog-store";
import { getStaticArticles } from "@/lib/blog-articles";
import { checkCreateForPublication, describePublicationFailure } from "@/lib/services/blog-publication";

const articleListQuerySchema = z.object({
  portal: z.enum(["ia", "ambiental"]).optional(),
  status: z.enum(["ALL", "PUBLISHED", "SCHEDULED", "PAUSED", "ARCHIVED", "DRAFT"]).optional(),
  includeCode: z.enum(["true", "false"]).optional(),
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
  const { portal, status, includeCode } = query.data;

  try {
    let dynamicArticles = await getStoredArticlesStrict();

    if (portal) dynamicArticles = dynamicArticles.filter((a) => a.portal === portal);
    if (status && status !== "ALL") dynamicArticles = dynamicArticles.filter((a) => a.status === status);

    const allResults = [...dynamicArticles];
    if (includeCode) {
      const portalsToFetch: ("ia" | "ambiental")[] = portal ? [portal] : ["ia", "ambiental"];
      for (const p of portalsToFetch) {
        const dynamicSlugs = new Set(allResults.filter((article) => article.portal === p).map((article) => article.slug));
        const staticList = getStaticArticles(p).filter((article) => !dynamicSlugs.has(article.slug)).map((a) => ({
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
    return NextResponse.json({ success: true, total: allResults.length, articles: allResults });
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

    // Instant cache invalidation
    try {
      revalidatePath(`/${created.portal}/blog`);
      revalidatePath(`/${created.portal}/blog/${created.slug}`);
      revalidatePath(`/admin/content`);
    } catch (e) {
      console.warn("[API Blog Articles] Notice: revalidatePath:", e);
    }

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
