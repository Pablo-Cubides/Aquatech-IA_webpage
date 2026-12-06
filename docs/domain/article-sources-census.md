# Censo de fuentes de artículos · mapa fuente × superficie

> **Actualización 2026-12-06 (SPEC-214, ING-ART-REPO): el repositorio manda.** Los 14 artículos públicos que solo vivían en PostgreSQL se migraron a `lib/articles/<portal>/*.ts`, y la precedencia se invirtió (§3): para un slug del registro gana el código y la fila de la BD queda tapada. Hoy hay **25 publicados, todos en código** (IA 9, Ambiental 16). Las tablas y la prueba de §1–§7 son la medición histórica del 2026-11-15; la cifra vigente y el flujo de contenido están en §8.

> **Encargo**: ARQ-004 · **Fecha de medición**: 2026-11-15 · **Medido sobre**: rama `refactor/ARQ-004-censo-articulos` (desde `main` `df6d41e`).
> Lo que no se pudo medir desde aquí (la base de datos de producción) está marcado como tal; no se ha estimado.

## 1. Las fuentes

| # | Fuente | Qué es | IA | Ambiental | Publicados (no retirados) |
|---|---|---|---|---|---|
| 1 | ~~`lib/blog-articles.ts` (`IA_ARTICLES`, `AMBIENTAL_ARTICLES`)~~ | Heredados: los primeros artículos, a mano. **Migrados a la fuente 3 en ARQ-007** (2026-11-17); `blog-articles.ts` ya no contiene artículos, solo la lógica de composición | 0 | 0 | — |
| 2 | ~~`lib/new-blog-articles.ts`~~ (borrado en ARQ-006a), ~~`lib/new-ambiental-articles.ts`~~ (borrado en ARQ-007) | Segunda tanda, a mano. Sus 5 artículos vivos pasaron a la fuente 3 | 0 | 0 | — |
| 3 | `lib/articles/index.ts` + `lib/articles/<portal>/*.ts` | Registro "un archivo por artículo" (SPEC-100, ADR-0008, `pnpm content:new`). Desde ARQ-007 es la **única** fuente estática: cada archivo valida su artículo con `blogArticleSchema` al cargarse | 2 (**9** desde SPEC-214) | 9 (**16**) | **IA 2 · Amb 9** (a 2026-11-15; hoy IA 9 · Amb 16, ver §8) |
| 4 | PostgreSQL (`BlogPost`) | Artículos publicados por la API del agente y el admin, sin desplegar | ~12 (dato de CONT) | — | **no verificado desde aquí** (a 2026-11-15). Medido el 2026-12-06: 20 filas, 14 públicas, ya migradas al registro (§8) |
| 5 | Caché de disco `content/blog/articles.json` | Copia de respaldo que escribe `blog-store`; fallback si la BD falla | 1 | 0 | 1 (`introduccion-a-los-agentes-autonomos-en-ingenieria`, obsoleto respecto de la BD) |
| — | `lib/retired-articles.mjs` | No es una fuente: lista de 14 slugs retirados y su redirección | | | |

**Total publicado en código: 11** (IA 2: `difusion-stable-diffusion`, `tokens-en-espanol-medicion-reproducible`; Ambiental 9). 11 de código + ~12 de la BD = los **23** que citaban otros cargos. Los demás conteos eran subconjuntos: 8 = solo `blog-articles.ts` sin quitar retirados (2 + 6), 11 = todo el código, 12 = lo que solo vive en la BD, 1 = el caché de disco (`getAllArticlesSync` lo suma al código).

**Colisiones de slug entre fuentes de código: ninguna** (prueba `findStaticSlugCollisions` y `articles-contract.test.ts`). Los slugs son únicos también entre portales.

## 2. ¿Deliberado o sedimento?

| Fuente | Veredicto | Por qué |
|---|---|---|
| PostgreSQL | **Deliberada** | Existe la API de agente de blog y el admin para publicar sin desplegar. Decisión del coordinador: no se consolida. |
| `articles/index.ts` | **Deliberada** | Es el flujo documentado en `CLAUDE.md`, el que escribe `pnpm content:new` y el que lee `lint-content`. |
| `blog-articles.ts` y `new-*.ts` | **Sedimento** | Dos oleadas de artículos escritos a mano antes de existir el registro y la API. 10 de los 15 artículos de `new-*` (los 9 de IA y 1 de ambiental) y 3 de los 8 heredados están **retirados**: son cuerpos de artículo muertos que se siguen empaquetando. |
| Caché de disco | **Sedimento con función** | Respaldo ante fallo de BD, pero hoy contiene 1 artículo obsoleto y los tests de `blog-store` escriben sobre el archivo versionado. |

**Fuente canónica recomendada**: PostgreSQL para lo que se publica en caliente y `articles/index.ts` para lo que se escribe como código. `blog-articles.ts` y `new-*.ts` son material a migrar o a podar (no hecho aquí: habría que mover 8 artículos vivos y borrar 13 retirados; encargo aparte).

## 3. Precedencia (decidida)

**Vigente desde 2026-12-06 (SPEC-214): `articles/index.ts` > PostgreSQL.** Para un slug que está en el registro se sirve siempre el código; una fila de la BD con ese slug queda tapada (`isManagedInRepository`, `composeArticles` y `getArticle` en `lib/blog-articles.ts`). PostgreSQL solo aporta los artículos cuyo slug no está en el registro (borradores y artículos nuevos).

- ~~La base manda porque es donde se edita en caliente~~ (decisión de ARQ-004, **revocada**): corregir un artículo a mano en la BD no deja revisión, diff ni historia; el dueño decidió que no aplica correcciones a mano y que los agentes las aplican con una PR.
- Entre fuentes de código no hay precedencia: un slug repetido en el registro es un error y la prueba lo detecta (`findStaticSlugCollisions`). Se borra o renombra el duplicado; no se reordena.
- Antes (histórico, 2026-11-15): heredados < `new-*` < `articles/index.ts` < PostgreSQL.

## 4. Mapa fuente × superficie

Leyenda: ✔ la ve · ✘ no la ve · ◐ solo como respaldo si la BD falla.

| Superficie | Código (1+2+3) | PostgreSQL | Caché disco | Antes de ARQ-004 → ahora |
|---|---|---|---|---|
| Listado `/<portal>/blog` | ✔ | ✔ | ◐ | `getAllArticles` (tolerante). Sin cambio |
| Página `/<portal>/blog/[slug]` | ✔ | ✔ (manda) | ◐ | `getArticle`. Sin cambio |
| Categorías | ✔ | ✔ | ◐ | `getAllArticles`. Sin cambio |
| **Portada `/ia` y `/ambiental`** | ✘ salvo `new-*` | ✘ | ✘ | **Antes**: solo `new-*.ts` → la portada IA salía **vacía** (sus 9 artículos están retirados) y la ambiental mostraba 3 de 9 sin ninguno de la BD. **Ahora**: `getLatestArticles(portal, 3)` sobre todas las fuentes |
| `sitemap.xml` | ✔ | ✔ | ◐ | **Antes** tolerante (BD caída → ~mitad en silencio hasta 1 h). **Ahora** `getArticlesForIndexing` (estricto en producción) |
| `llms.txt`, `llms-full.txt` | ✔ | ✔ | ◐ | Igual que el sitemap |
| "Nosotros" (contador) | ✔ | ✔ | ✘ | **Nuevo**: `getPublishedArticleCount`, estricto; sin BD no se pinta la cifra |
| Admin (`/admin`, `/api/admin/blog/articles`) | ✔ | ✔ | ◐ | Sin cambio |
| `lint-content.mjs` | solo fuente 3 (1 de 11) | ✘ | ✘ | Sigue viendo solo el registro. Ver §5 |
| `articles-contract.test.ts` (nuevo) | ✔ las 3 | ✘ | ✘ | **Nuevo**: valida cada artículo de código contra `blogArticleSchema` |

## 5. Hallazgos que salen del censo

1. **La portada IA estaba vacía** y nadie lo sabía: leía solo `new-blog-articles.ts`, cuyos 9 artículos están todos retirados. Corregido.
2. **El lint no validaba nada**: `lint-content.mjs` solo recorre `lib/articles/<portal>/` y su capa Zod nunca se ejecutó (buscaba `apps/web/src/lib/contracts/article.zod.ts`, que no existe, y además importaba rutas de Windows sin `file://` y un índice sin extensión que Node no resuelve). La capa Zod se ha pasado a una prueba de vitest que ve las tres fuentes de código.
3. **6 de los 11 artículos publicados en código incumplen el contrato** (más de 7 tags, y uno con ids de subsección que no son kebab-case). Quedan listados en `KNOWN_VIOLATIONS` como un trinquete que solo puede disminuir. Arreglarlos es contenido (CONT).
4. **La escritura en BD no usa el contrato canónico**: la API de admin valida con su propio `createArticleSchema`, no con `blogArticleSchema`. Los artículos de la BD no se pueden linar en CI sin base de datos; la defensa real es validar al escribir. Pendiente (SEC/CONT).
5. **Los tests de `blog-store` escriben sobre `content/blog/articles.json`**, un archivo versionado.
6. **Había dos capas que tragaban el error de la BD** (`getStoredArticles` y `getAllArticles`), de modo que ningún consumidor podía detectar el fallo. Resuelto con las variantes estrictas (§6).

## 6. Qué cambia en el código

- `getStoredArticlesStrict()` y `getAllArticlesStrict()`: mismo filtrado, misma fusión y misma precedencia que las tolerantes (comparten `composeArticles` e `isPubliclyVisible`) pero **no capturan** el error de la BD. Con tests que fijan: BD sana ⇒ estricta = tolerante; BD caída ⇒ la estricta lanza y la tolerante degrada.
- `getArticlesForIndexing(portal)` (sitemap, `llms.txt`, `llms-full.txt`): en producción de Vercel el fallo **se propaga** (rompe el build y el despliegue anterior sigue sirviendo; en una revalidación en caliente Next conserva la última versión buena). En otros entornos degrada con error en el log y señal de observabilidad (`indexable-articles-incomplete`). Salida de emergencia: `ALLOW_INCOMPLETE_CONTENT=1`.
- `getPublishedArticleCount(portal)`: `null` si la BD falla. Los "Nosotros" no pintan la tarjeta en ese caso.

## 8. Migración al repositorio (SPEC-214, 2026-12-06)

**Medido** con una lectura de solo lectura de `blog_posts` a través de `@ia-next/database` (TLS verificado), contrastada con el sitemap y `llms-full.txt` de producción (cada fila visible está en ambos con el mismo título; las futuras, la archivada y la retirada no): 20 filas.

| Portal | En la BD | Migrados al repositorio | Se quedan en la BD |
|---|---|---|---|
| IA | 11 | 7 (`agentes-de-inteligencia-artificial-para-negocios`, `chatgpt-gemini-claude-para-empresas`, `consumo-de-agua-de-la-inteligencia-artificial`, `disfraz-halloween-inteligencia-artificial`, `guia-practica-implementacion-ia-empresas`, `introduccion-a-los-agentes-autonomos-en-ingenieria`, `que-es-un-modelo-de-lenguaje`) | 4: `como-implementar-ia-en-una-empresa` (retirado), `riesgos-inteligencia-artificial-tratamiento-agua` (archivado), `ia-para-cierre-de-ano-empresa` y `tendencias-inteligencia-artificial-2027-empresas` (programados a futuro) |
| Ambiental | 9 | 7 (`como-leer-informe-laboratorio-agua-parametros`, `como-predecir-riesgos-de-calidad-del-agua-con-turbidez-ph-cloro-residual-e-irca`, `gestion-ambiental-empresarial-colombia`, `humedales-artificiales-aguas-residuales`, `plan-de-contingencia-sequia-industria-colombia`, `software-gestion-ambiental-agua`, `tratamiento-de-aguas-residuales-industriales-en-colombia`) | 2: `que-hacer-si-el-irca-es-alto` y `residuos-fiestas-fin-de-ano-agua` (programados a futuro) |

- **Precedencia vigente:** registro de código > PostgreSQL. `isManagedInRepository(portal, slug)` (`lib/blog-articles.ts`) decide; la fila tapada no se sirve, no se lista en el panel y la API de admin rechaza modificarla (`409`). PostgreSQL sigue siendo la fuente de los borradores y de los artículos que nacen en el panel o con la API del agente.
- **Por qué no se migraron los programados a futuro:** un artículo de código no mira `status` ni la fecha, así que migrarlos los publicaría antes de tiempo. El día que cada uno se publique se mueve al repositorio con la misma receta.
- **Cero cambios:** el texto se guardó tal cual (mismo Markdown, etiquetas, categoría, fechas, extracto, imagen, autor, referencias y FAQ), sin `dateModified` (los de la BD no lo tenían) y con `readTime` igual al que el sitio ya derivaba del contenido. Prueba comparativa producción vs vista previa adjunta a la PR.
- **Excepción de etiquetas:** 12 de los 14 se publicaron con dos etiquetas antes de SEC-004b; se conservan (`lib/articles/migrated-legacy.ts`, solo puede encoger). Están en `KNOWN_VIOLATIONS` de `articles-contract.test.ts`.
- **Flujo de contenido:** Redacción edita el archivo y abre una PR; Rigor comprueba cifras y fuentes; el coordinador la fusiona. El panel no sirve para corregir estos artículos.
- **Caché de disco** (`content/blog/articles.json`, fuente 5): ya no puede servir ninguno de estos slugs, porque el código gana antes de consultarla.

## 7. Poda de ARQ-006a (2026-11-15)

Se borraron los cuerpos de los **13 artículos retirados** que seguían empaquetándose (los 14 slugs de `retired-articles.mjs` menos `gestion-comunitaria-...`, que ya no tenía cuerpo en código): 9 de `new-blog-articles.ts` (el archivo entero, que se borra porque quedaba vacío), 3 de `blog-articles.ts` y 1 de `new-ambiental-articles.ts`. Las redirecciones 301 y el filtro `isRetiredArticle` no cambian. Quedan 3 artículos vivos con `nextArticle` apuntando a un slug retirado (funciona por la redirección 301; es contenido, de CONT).
