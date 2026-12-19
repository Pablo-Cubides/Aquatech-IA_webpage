# AquatechIA — Architecture

> Verified against the code on 2026-12-06. Where this file and a manifest, `schema.prisma`, `next.config.mjs`, a spec or an ADR disagree, the latter win; fix this file.
> Not documented here on purpose: exact dependency versions (manifests and lockfile), per-endpoint tables (read the route folder) and per-tool details (each tool has its own README and spec).

## 1. What it is

A Turborepo + pnpm monorepo that serves **two portals from one Next.js app**: IA (dark theme) and Ambiental (light theme). Portals are isolated: they never import from each other (ADR-0002, ADR-0014); shared code lives outside `(portals)/`.

| Piece | Role |
|---|---|
| `apps/web` | Next.js 16 (App Router, React 19): both portals, `/admin`, SEO surfaces and most `/api/*` routes. Port 3000. |
| `apps/api` | Next.js API app (port 3001): Brevo webhook and newsletter, grade reports, AquaQuiz. The web app reaches it through rewrites in `next.config.mjs`. |
| `packages/@ia-next/contracts` | Canonical Zod schemas (`blogArticleSchema`, image manifest, grade reports, AquaQuiz). |
| `packages/@ia-next/database` | The only schema (`prisma/schema.prisma`) and the Prisma 7 client. All DB access goes through it (ADR-0006). |
| `packages/@ia-next/ui` | Shared components. |
| `packages/@ia-next/{eslint,prettier,typescript}-config` | Shared tooling config. |

Stack: Next.js 16, React 19, TypeScript strict, Tailwind 3, Prisma 7 on PostgreSQL (Supabase), NextAuth 4, Zod 4, Vitest, Sentry, Upstash Redis (optional), Brevo.

## 2. Repository layout

```
apps/web/src/
  app/(portals)/ia|ambiental/(marketing)/   herramientas/, autor/herramientas/, blog/, categoria/, cursos/, perfil/, nosotros/...
  app/admin/                 admin panel (content, users, tools)
  app/api/                   web API routes (admin/blog, normas, notes, health, tiles, proxies of public datasets...)
  app/md/[portal]/[slug]/    Markdown version of each article (rewrite target of /{portal}/blog/{slug}.md)
  app/seo/sitemap/           sitemap handler (rewrite target of /sitemap.xml)
  app/llms.txt, llms-full.txt, robots.ts
  lib/                       security/, services/, seo/, admin/, articles/ (code articles), schemas/, observability/...
  proxy.ts                   Next 16 proxy (formerly middleware): CORS for /api and CSP nonce for /admin and /auth
apps/api/src/app/api/        auth (501 placeholder), email/webhook, newsletter, grade-reports, aquaquiz, health
packages/@ia-next/           contracts, database, ui, *-config
specs/                       one folder per spec (spec.md, plan.md, tasks.md); index in specs/README.md
docs/                        adr/, contracts/ (OpenAPI), domain/, normativa/, MASTER_DOCUMENTATION.md, INDEX.md, MAINTENANCE.md
.specify/                    constitution, agent instructions, templates and the scripts behind the `pnpm` governance commands
.github/workflows/           ci.yml, content-lint.yml, image-budget.yml, spec-lint.yml, supabase-keepalive.yml
```

Public tool routes live under `/ia/herramientas/*` and `/ambiental/herramientas/*`. Classroom tools (aula-score, consulta-nota, ruleta-academica, proyectos-investigacion, aquaquiz) live under `/{portal}/autor/herramientas/*` and are served `noindex`. Retired URLs are permanent redirects in `next.config.mjs` (for example `/ia/productos` → `/ia/herramientas` and `/ambiental/productos` → `/ambiental/herramientas`).

## 3. Data

`schema.prisma` has 31 models. By area: auth (`User`, `Account`, `Session`, `VerificationToken`), blog (`BlogPost` with status `DRAFT | SCHEDULED | PUBLISHED | PAUSED | ARCHIVED`, read and written through `prisma.blogPost`), classroom tools (`Note`, `QuestionSet`, `Question`, `GradeReport`, `GradeRequestWindow`, the `Quiz*` family), operations (`SystemLog`, `AdminLog`, `ToolAnalytics`, `EmailEvent`, `RateLimitWindow`) and legacy tables with no code behind them today (`Payment`, `CreditLog`, `Tool`, `ToolUsage`, `Content`, `EditorSection`).

- There is **no `db push` and no Prisma Migrate history**: schema changes are the manual SQL files in `packages/@ia-next/database/prisma/migrations/manual/`, applied by hand. Never run them against production to prepare a demo.
- Articles come from two sources: **code** (`apps/web/src/lib/articles/`, one file per article registered in `articles/index.ts`, ADR-0008) and the **database** (`BlogPost`, for drafts and articles born in `/admin/content` or through the agent API). **The repository wins** (SPEC-214, 2026-12-06): for a slug that is in the registry the code version is served and a database row with that slug is hidden; the panel shows such articles read-only («Este artículo se gestiona en el repositorio») and the admin API answers `409` to any `PATCH` or `POST` on them. All published articles of 2026-12-06 (25) are in code; a content correction is a pull request (Redacción edits the file, Rigor checks figures, the coordinator merges). Both sources are validated by the same canonical schema (section 6); 12 migrated articles keep their two original tags through a closed, shrink-only exception (`lib/articles/migrated-legacy.ts`).

## 4. Authentication and authorization

- Users: **NextAuth** with Google and credentials providers, Prisma adapter, **JWT sessions** (`apps/web/src/lib/auth.ts`). Login attempts are rate limited and never reveal whether an email exists (SEC-002).
- Roles: `USER`, `ADMIN`, `MODERATOR`. `ADMIN` is re-read from the database on every admin action, not from the JWT, so a demoted admin loses access immediately; if the DB is down the answer is "not admin" (`lib/security/admin-session.ts`).
- `/api/admin/blog/*` accepts an ADMIN session **or** `Authorization: Bearer <BLOG_AGENT_API_KEY>` (agents); token attempts are rate limited per IP and fail closed (`lib/security/blog-admin-auth.ts`). The list query (`portal`, `status`, `includeCode`, `limit`) is documented in [docs/contracts/admin-blog-articles-api.md](docs/contracts/admin-blog-articles-api.md).
- `apps/api` `/api/auth` is a deliberate `501 Not implemented` placeholder; there is no Firebase flow in the code today.
- Brevo webhooks authenticate with a Bearer secret (`BREVO_WEBHOOK_SECRET`), not an HMAC signature (SEC-004).

## 5. Security layers

- Validate every input with Zod at the boundary; the admin article API uses closed schemas (`lib/schemas/blog-article.zod.ts`).
- **Rate limiting** (`lib/security/rate-limit.ts`): PostgreSQL store by default (`RateLimitWindow`), Upstash Redis if its env vars exist, `RATE_LIMIT_BACKEND` forces one. Each call chooses `failureMode` open or closed (closed for anything that guards a privilege).
- **CSP by tiers** (ADR-0017): public pages get a static CSP from `next.config.mjs` headers (so they stay CDN-served); `/admin` and `/auth` get a per-request nonce from `proxy.ts`.
- Secrets live in Vercel and local ignored files; `lefthook` runs a secret scan on every commit.

## 6. Blog: publishing, editing and cache invalidation

**Publishing contract (SEC-004b, ADR-0016).** The API takes a flat input shape. For `PUBLISHED` and `SCHEDULED` it converts the input to the shape the server would store and validates it against `blogArticleSchema` (same rules as code articles: 3–7 tags, usable excerpt, safe image URLs, length caps). Drafts, paused and archived articles stay lax. Reading from the database never validates (fail open: showing an old article beats hiding it). PATCH validates the whole result when publishing or resuming, and only what it touches when editing an already published article (`lib/services/blog-publication.ts`).

**Editing database articles (SPEC-213).** `/admin/content` edits title, excerpt, structured body, subsections, callouts, references and tags of database articles (code articles, now including every article published before 2026-12-06, are read-only: SPEC-214). It loads and saves from PostgreSQL only — a DB failure is shown as an error, never as a disk-fallback save — and PATCHes only the fields that changed. The editor offers guided editorial proposals (`lib/admin/article-review-guides.ts`, `article-editing.ts`): each is resolved against the loaded record, never guessed, and «Aceptar todas y guardar» is meant to apply every unique, safe one in a single PATCH, with «Deshacer» as the safety net. **Fixed defect (2026-12-06, T021/T022):** on the agents article «Aceptar todas» once deleted text no proposal targeted. The engine now matches cues by whole word, never takes a heading or a bold bullet label as part of a replaced sentence, counts a proposal as «ya aplicada» only with the article fragment that proves it, refuses to save (and lists the text) if a run would lose anything no proposal was bound to, and shows a summary and diff for review before the single «Guardar N cambios» save; the agents guide is retired. Publishing an article with fewer than 3 tags is rejected by the contract; the list explains it and opens the editor.

**Cache invalidation.** Every create, edit, pause, resume and delete calls `revalidateBlogSurfaces` (`lib/services/blog-revalidation.ts`), which revalidates: `/{portal}/blog`, `/{portal}/blog/{slug}`, `/md/{portal}/{slug}`, `/seo/sitemap`, `/llms.txt`, `/llms-full.txt` and `/admin/content`. It is called with the old and the new location on a slug or portal change, tries each path on its own and never throws (a cache failure must not turn a saved change into an error).

Two rules explain the paths:

1. **Revalidate the rewrite destination, not the public URL.** Next 16 tags each response with `_N_T_<pathname of the handler that served it>` and `revalidatePath(p)` marks exactly that tag. `/ia/blog/x.md` is rewritten to `/md/ia/x` and `/sitemap.xml` to `/seo/sitemap`, so those are the paths to invalidate.
2. **Do not serve `/sitemap.xml` from a file named `sitemap.xml`.** On Vercel the pathname `/sitemap.xml` was served as a static deployment file (`X-Vercel-Cache: HIT`, `Age` over 3600, `max-age=0`, no charset) whether it was declared by `app/sitemap.ts` or by `app/sitemap.xml/route.ts`; neither `revalidate` nor `revalidatePath` regenerated it. Handlers reached through a rewrite (the `.md` ones) did regenerate. So `app/seo/sitemap/route.ts` (`force-static`, `revalidate = 3600`, explicit `s-maxage`) is reached through the rewrite in `next.config.mjs`. A test fails if `app/sitemap.ts` or `app/sitemap.xml/` reappear. Expected headers: `Content-Type: application/xml; charset=utf-8`, `Cache-Control: public, max-age=3600` at the edge. The root cause is inferred from behaviour (Vercel's builder is not inspectable), and live regeneration has since been observed: after pausing and republishing an article from the panel, `/sitemap.xml` answered `X-Vercel-Cache: REVALIDATED`, `Age: 0`, and the list went from 74 to 75 URLs.

Revalidation windows without a save: blog index 1 h, article page 6 h, sitemap, `llms.txt`, `llms-full.txt` and `.md` 1 h. In production a database failure while regenerating these surfaces propagates (Next keeps the last good version) instead of publishing a half-empty one (`lib/articles-for-indexing.ts`, `ALLOW_INCOMPLETE_CONTENT=1` is the emergency exit).

## 7. Observability

- Sentry (`@sentry/nextjs`, `instrumentation*.ts`); structured logger without personal data (OPS-006).
- `GET /api/health`: `ok`, `degraded` (an optional dependency fails, or the site served reduced content because of a DB outage in the last 10 min) or `down` with 503 (DB). Anonymous callers get only status and timestamp; details need an ADMIN session or `HEALTH_CHECK_TOKEN`.
- `supabase-keepalive.yml` pings the database on a schedule.

## 8. Build, CI and deploy

- Commands: `pnpm dev | build | lint | typecheck | test`; governance: `pnpm lint:specs`, `lint:content`, `release:preflight` (9 checks, also run by the `lefthook` pre-push hook; `--no-verify` is forbidden, constitution §8.4).
- `ci.yml` (Node 20): install with frozen lockfile, ESLint, `tsc`, tests with a 60% coverage floor on lines, branches and functions, build plus bundle budget, `pnpm audit`. `spec-lint.yml` requires «Spec: SPEC-NNN» in a PR body.
- Deploy: trunk-based (ADR-0011). Merging to `main` auto-deploys the `aquatech-ia` project on Vercel; there is no `vercel.json`, configuration lives in `next.config.mjs` and the Vercel project.

## 9. Known gaps (as of 2026-12-06)

- **Payments are gone from the code.** The MercadoPago routes (`/api/payments`, `/api/mp/webhook`) and `lib/payment.ts` were removed on 2026-11-17; SPEC-001/003 and ADR-0004 still describe them, and the credit tables remain in the schema. Treat them as history until a spec brings payments back.
- SPEC-213 stays `implementing` until the «Aceptar todas y guardar» defect above is fixed.
- `apps/web/src/lib/cache/redis-cache.ts` has no importers.
- `docs/contracts/` keeps old copies of the Zod schemas; the canonical ones are in `packages/@ia-next/contracts`. `docs/contracts/openapi.yaml` still lists payment and credit endpoints.
