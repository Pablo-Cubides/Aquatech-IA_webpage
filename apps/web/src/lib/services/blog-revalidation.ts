import { revalidatePath } from "next/cache";

/** Dónde vive (o vivía) un artículo: lo único que hace falta para saber qué rutas dependen de él. */
/**
 * Destino del rewrite `/sitemap.xml` -> `/seo/sitemap` (next.config.mjs): la ruta que Next etiqueta es esta, no la pública.
 * El sitemap no puede servirse desde `/sitemap.xml` directamente: en Vercel esa ruta quedaba como estático del despliegue.
 */
export const SITEMAP_ROUTE = "/seo/sitemap";

export interface ArticleLocation {
  portal: string;
  slug: string;
}

/**
 * Rutas que cambian cuando un artículo dinámico se crea, edita, pausa, republica o elimina (SPEC-213 T019).
 *
 * Next 16 etiqueta cada resultado en caché con la ruta que lo sirve (`_N_T_<pathname>`) y `revalidatePath`
 * marca esa misma etiqueta; por eso el argumento es la ruta tal cual se visita, con su extensión
 * (`/llms.txt`), y, si hay un rewrite, el DESTINO y no la URL pública: el `.md` de cada artículo
 * (`/ia/blog/x.md`) se reescribe a `/md/ia/x` y el sitemap (`/sitemap.xml`) a `/seo/sitemap` (next.config.mjs);
 * son esas las rutas a invalidar.
 *
 * Se pasan TODAS las ubicaciones involucradas (la de antes y la de después de un cambio de slug o de portal):
 * la ruta vieja tiene que dejar de servir el artículo y la nueva tiene que empezar a hacerlo.
 */
export function blogRevalidationPaths(locations: readonly ArticleLocation[]): string[] {
  const paths = new Set<string>();
  for (const { portal, slug } of locations) {
    paths.add(`/${portal}/blog`);
    paths.add(`/${portal}/blog/${slug}`);
    paths.add(`/md/${portal}/${slug}`);
  }
  paths.add(SITEMAP_ROUTE);
  paths.add("/llms.txt");
  paths.add("/llms-full.txt");
  paths.add("/admin/content");
  return [...paths];
}

/**
 * Invalida la página del artículo, el índice del blog y las superficies de indexación (sitemap, llms.txt,
 * llms-full.txt y el .md). Nunca lanza: el artículo ya está guardado, y un fallo de caché no puede
 * convertir un guardado correcto en un error. Cada ruta se intenta por separado para que una que falle
 * no deje sin invalidar las demás.
 */
export function revalidateBlogSurfaces(...locations: ArticleLocation[]): void {
  for (const path of blogRevalidationPaths(locations)) {
    try {
      revalidatePath(path);
    } catch (e) {
      console.warn(`[API Blog Articles] Notice: revalidatePath(${path}):`, e);
    }
  }
}
