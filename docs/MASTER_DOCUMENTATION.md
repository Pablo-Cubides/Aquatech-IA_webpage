# AquatechIA — Developer Guide

**Last verified:** 2026-12-06 against the code. For how the system fits together read [ARCHITECTURE.md](../ARCHITECTURE.md); this guide covers day-to-day work: setup, the tool inventory, the article admin panel and troubleshooting. Exact versions live in the manifests and the lockfile.

## 1. Quick start

```pwsh
git clone https://github.com/Pablo-Cubides/Aquatech-IA_webpage.git
cd Aquatech-IA_webpage
pnpm install --frozen-lockfile     # also generates the Prisma client (postinstall)
copy .env.example .env.local       # then fill in local values; never commit .env.local
pnpm dev                           # web on :3000, api on :3001
```

Node 24 is used for development (minimum 20.19, CI runs 20). The Prisma client needs access to Prisma's engine downloads and `next/font` needs Google Fonts at build time. Behind a proxy, set `HTTP_PROXY`/`HTTPS_PROXY` and, on Node 24, `NODE_USE_ENV_PROXY=1`.

Environment variables are documented, with comments, in `.env.example`. The ones that matter most: `DATABASE_URL` / `DIRECT_URL` (PostgreSQL), `NEXTAUTH_SECRET` / `NEXTAUTH_URL`, `GOOGLE_CLIENT_ID` / `GOOGLE_CLIENT_SECRET`, `BLOG_AGENT_API_KEY` (agent token for the blog API), `BREVO_API_KEY` / `BREVO_WEBHOOK_SECRET`, `UPSTASH_REDIS_REST_*` (optional rate-limit store), `SENTRY_DSN`, `HEALTH_CHECK_TOKEN`. Production values live in Vercel only.

## 2. Everyday commands

```pwsh
pnpm --filter @ia-next/web run test       # also: @ia-next/api
pnpm typecheck
pnpm lint
pnpm test:sdd-governance                  # spec lint + content lint
pnpm release:preflight                    # 9 checks; also runs on git push (lefthook). Never use --no-verify
pnpm --filter @ia-next/database exec prisma generate   # regenerate the client after a schema change
```

Schema changes are manual SQL files in `packages/@ia-next/database/prisma/migrations/manual/` (no `db push`, no Prisma Migrate). Features start from a spec: `pnpm spec:new <slug>` (see `specs/README.md` and `.specify/memory/constitution.md`).

## 3. Tool inventory

Each tool has a spec (`specs/2xx-*`) and most have a README next to the code. Paths are under `apps/web/src/app/(portals)/<portal>/(marketing)/`.

| Portal | Route | Tool |
|---|---|---|
| IA | `/ia/herramientas/visor-difusion` | Diffusion visualizer (`/api/visor-step`, `/api/visor-prompts`, `/api/visor-export-gif`) |
| IA | `/ia/herramientas/parametros-decodificacion` | LLM decoding parameters playground |
| IA | `/ia/herramientas/filtrado-ia` | How AI content filtering works |
| IA | `/ia/herramientas/como-funcionan-llm` | Step-by-step LLM explainer |
| IA | `/ia/herramientas/modelos-tendencia`, `/ia/herramientas/papers-ia` | Trending models (Hugging Face) and papers (arXiv) |
| Ambiental | `/ambiental/herramientas/visor-mapas-ambientales` | Map viewer (MapLibre); public-data proxies under `/api/gbif`, `/api/wqp`, `/api/firms`, `/api/eonet`, `/api/usgs`, `/api/tiles` |
| Ambiental | `/ambiental/herramientas/normas-ambientales` | Regulations browser (`/api/normas`, `/api/sectores`, `/api/paises`; JSON source in `apps/web/data/json/`) |
| Ambiental | `/ambiental/herramientas/generador-matrices` | EIA matrices (Leopold, Conesa, Battelle); helpers in `apps/web/src/lib/matrices.ts` |
| Ambiental | `/ambiental/herramientas/analisis-correlaciones` | Statistical correlation analysis |
| Ambiental | `/ambiental/herramientas/indice-calidad-agua`, `/indice-calidad-aire` | Water and air quality indices (`/api/aqi-*`, `/api/openaq`, `/api/openmeteo`) |
| Both | `/{portal}/autor/herramientas/{aula-score, consulta-nota, ruleta-academica, proyectos-investigacion, aquaquiz}` | Classroom tools; `noindex`, reached by direct link. Grades and AquaQuiz are served by `apps/api` through rewrites. |

Other public pieces: the blog (`/{portal}/blog`, `/{portal}/categoria`), `/guia/*` guides, `/ia/coach-salud`, `/links`, `/faq`, `/soporte`. Admin pages: `/admin` (content, users, tools: maps, notes, question banks, regulations). Per-tool READMEs are listed in [INDEX.md](INDEX.md).

## 4. Managing blog articles from `/admin/content`

Requires an ADMIN session (the API also accepts the agent Bearer token). Only **database** articles (drafts and new articles) are editable; code articles in `apps/web/src/lib/articles/` are read-only and visibly distinct, with the note «Este artículo se gestiona en el repositorio». Since 2026-12-06 ([SPEC-214](../specs/214-articulos-en-repositorio/spec.md)) that includes every article published until then: **to correct a published article, edit its file `apps/web/src/lib/articles/<portal>/<slug>.ts` on a branch and open a pull request** (Redacción edits, Rigor checks figures and sources, the coordinator merges; no hand edits in the panel). The admin API answers `409` to a `PATCH` or `POST` for a slug that lives in the repository, and a database row with that slug is hidden.

- **Publish, pause, resume, delete** from the list. Publishing (or resuming) validates the article against the canonical contract (SEC-004b, [ADR-0016](adr/0016-contrato-articulos-api-y-codigo.md)): 3 to 7 tags, a usable excerpt, safe image URLs. If it fails, the list says what is missing (for example «Agrega al menos 3 etiquetas…») and opens the editor.
- **Edit** title, excerpt, introduction, sections, subsections, callouts, references and **tags** (comma separated, 1–40 characters each, at most 7). Only changed fields are sent; slug, dates, status and untouched metadata are never altered. A database failure is shown as an error; nothing is saved to disk as a fallback.
- **Guided corrections.** Articles with an editorial guide list proposals with rationale and sources. A proposal is applied only when its target fragment is found uniquely in the loaded article; ambiguous ones let you pick the fragment, unsafe or unmatched ones stay visible and inert. **«Aceptar todas y guardar»** applies every safe proposal in one PATCH (no second confirmation), reports «Aplicadas / Ya aplicadas / Omitidas» and unsaved manual edits included; **«Deshacer»** PATCHes the previous values back. «Nada pendiente» means the article already has everything. «Aceptar todas» is a two-step action since the fix of 2026-12-06 (SPEC-213 T021/T022): the first click only shows the summary and the diff per section, and only «Guardar N cambios» saves; if a run would lose text no proposal was bound to, it refuses and lists it. Still diff the whole article before and after: «ya aplicada» is not proof that nothing else changed.
- **After every save** the article page, the blog index, the `.md` version, the sitemap, `llms.txt` and `llms-full.txt` are revalidated (`revalidateBlogSurfaces`). Why the rewrite destinations (`/md/{portal}/{slug}`, `/seo/sitemap`) are revalidated instead of the public URLs, and why `/sitemap.xml` is a rewrite, is explained in [ARCHITECTURE.md §6](../ARCHITECTURE.md). Spec: [SPEC-213](../specs/213-admin-article-editing/spec.md).

## 5. Troubleshooting

- **The sitemap or `llms.txt` did not change after a save.** `curl -sI https://aquatechia.com/sitemap.xml` and read `X-Vercel-Cache` and `Age`: right after a save expect `MISS`/`REVALIDATED` (or a low `Age`); `HIT` with a large `Age` means it is served from cache until the next revalidation (at most 1 h). Never add `app/sitemap.ts` or `app/sitemap.xml/` back (a test guards it).
- **Prerender errors for a page that uses `useSearchParams`**: wrap the client component in `Suspense` or keep the hook in a `'use client'` child.
- **429 from a public endpoint**: the limit store is PostgreSQL by default (`RateLimitWindow`); with Upstash configured check its quota. `RATE_LIMIT_BACKEND` forces one.
- **Publishing fails with a 400 about the contract**: the response lists the failing fields; fix them in the editor (see section 4).
- **Production build fails because the database is unreachable while regenerating indexing surfaces**: intentional (the previous deployment keeps serving). `ALLOW_INCOMPLETE_CONTENT=1` deploys anyway with only code articles; remove it as soon as the database is back.

## 6. Glossary

- **Portal**: one of the two themed sites (IA, Ambiental) inside `apps/web`.
- **Code article / database article**: article defined in TypeScript (`lib/articles/`) vs stored in `BlogPost` and edited in `/admin/content`.
- **Surface (indexing)**: sitemap, `llms.txt`, `llms-full.txt` and the per-article `.md`; they depend on which articles are visible.
- **Spec / ADR / task code (T0xx, SEC-, OPS-, CONT-, VIS-, DOM-)**: `specs/` and `docs/adr/` hold the requirements and decisions; the prefixed codes are work-stream tickets cited in commits and comments.
