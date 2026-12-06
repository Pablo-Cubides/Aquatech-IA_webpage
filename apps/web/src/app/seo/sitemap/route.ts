import { NextResponse } from "next/server";
import { buildSitemapEntries, renderSitemapXml } from "@/lib/seo/sitemap-entries";

// Route handler y no `sitemap.ts` a proposito (SPEC-213 T020): sitemap.ts es una ruta de metadatos que Next sirve con
// `Cache-Control: public, max-age=0, must-revalidate`, y en Vercel quedo como archivo estatico del despliegue
// (X-Vercel-Cache: HIT con Age > 3600): ni `revalidate` ni `revalidatePath("/sitemap.xml")` lo regeneraban, y un
// articulo publicado, pausado o con otro slug no entraba ni salia hasta el siguiente deploy. Con el mismo patron que
// llms.txt, llms-full.txt y md/[portal]/[slug] (estatico + revalidate + Cache-Control con s-maxage) si se regenera.
// La URL sigue siendo /sitemap.xml y robots.ts la sigue declarando.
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
