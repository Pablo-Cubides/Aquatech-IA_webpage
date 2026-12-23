/**
 * Fecha de cambio SOLO para el sitemap (<lastmod>), por ruta (ING-H1, aprobado por Andrés el 22-dic-2026).
 *
 * Regla: una entrada por cada URL con un cambio de FONDO, con la fecha en que cambió (AAAA-MM-DD). Un enlace cambiado o un
 * campo interno no cuentan.
 *
 * Esta fuente es DELIBERADAMENTE distinta de `dateModified` del artículo y de `realModifiedDate`: esos alimentan el JSON-LD
 * y la fecha visible, y siguen sin cambiar. Aquí no se lee ni se escribe nada de eso: solo `sitemap-entries.ts` importa este
 * archivo (lo exige `sitemap-lastmod.test.ts`). Para añadir una URL: ruta absoluta sin dominio y su fecha real.
 */
export const SITEMAP_LASTMOD: Readonly<Record<string, string>> = {
  // 2026-12-22: contenido corregido, unido o ampliado en los artículos
  "/ambiental/blog/matrices-eia-leopold-conesa": "2026-12-22",
  "/ia/blog/que-es-un-modelo-de-lenguaje": "2026-12-22",
  "/ambiental/blog/plan-de-contingencia-sequia-industria-colombia": "2026-12-22",
  "/ia/blog/chatgpt-gemini-claude-para-empresas": "2026-12-22",
  "/ia/blog/disfraz-halloween-inteligencia-artificial": "2026-12-22",
  // 2026-12-22: las tres páginas de matriz ganaron su ejemplo resuelto
  "/ambiental/herramientas/generador-matrices/matrices/leopold": "2026-12-22",
  "/ambiental/herramientas/generador-matrices/matrices/conesa": "2026-12-22",
  "/ambiental/herramientas/generador-matrices/matrices/battelle": "2026-12-22",
  // 2026-12-23: RIG-040
  "/ambiental/blog/gestion-ambiental-empresarial-colombia": "2026-12-23",
};

/** Fecha del sitemap de una ruta (`/ia/blog/x`), o `undefined` si no tiene un cambio de fondo registrado. */
export function sitemapLastmodFor(pathname: string): string | undefined {
  return SITEMAP_LASTMOD[pathname];
}
