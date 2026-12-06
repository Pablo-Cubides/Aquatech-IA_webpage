import { NextResponse } from "next/server";
import { buildSitemapEntries, renderSitemapXml } from "@/lib/seo/sitemap-entries";

// Este handler NO vive en app/sitemap.xml/ a proposito (SPEC-213 T020). Ni sitemap.ts (ruta de metadatos, con
// `Cache-Control: public, max-age=0, must-revalidate`) ni un route.ts en app/sitemap.xml/ llegaron a regenerarse en
// Vercel: en produccion /sitemap.xml siguio como archivo estatico del despliegue (X-Vercel-Cache: HIT con Age > 3600,
// `Content-Type: application/xml` sin charset y el max-age=0 de metadatos) aunque el build local guardaba las cabeceras
// de este handler. Se trata el pathname /sitemap.xml por su nombre, no por quien lo sirve. Se sirve igual que el .md de
// cada articulo (/ia/blog/x.md -> /md/ia/x, que si se regenera en produccion): next.config.mjs reescribe /sitemap.xml a
// /seo/sitemap, y revalidateBlogSurfaces invalida este DESTINO, que es la ruta que Next etiqueta (`_N_T_/seo/sitemap`).
// La URL publica sigue siendo /sitemap.xml y robots.ts la sigue declarando.
export const dynamic = "force-static";
export const revalidate = 3600;

export async function GET() {
  return new NextResponse(renderSitemapXml(await buildSitemapEntries()), {
    status: 200,
    headers: {
      "Content-Type": "application/xml; charset=utf-8",
      "Cache-Control": "public, max-age=3600, s-maxage=3600, stale-while-revalidate=86400",
    },
  });
}
