# Maintenance and operations

Checked against the repository on 2026-12-06. Architecture is in [ARCHITECTURE.md](../ARCHITECTURE.md); day-to-day work in [MASTER_DOCUMENTATION.md](MASTER_DOCUMENTATION.md).

## Routine

- **Dependencies**: CI runs `pnpm audit --audit-level moderate` and blocks on findings (SPEC-107, ADR-0012). Update in a branch, run `pnpm release:preflight`, merge to `main` (auto-deploys to Vercel).
- **Database keep-alive**: `.github/workflows/supabase-keepalive.yml` pings Supabase on a schedule so the project does not pause from inactivity. If it fails repeatedly, check the workflow's secrets before assuming an outage.
- **Rate limits**: the default store is PostgreSQL (`RateLimitWindow`). If Upstash is configured, review its usage monthly; `RATE_LIMIT_BACKEND=postgres|upstash` forces one.
- **Backups**: confirm Supabase backups and retention; restore steps are not kept in this repository.
- **Upgrades** (Next.js, React, Prisma, TypeScript): isolated branch, full test suite, then check `'use client'` and prerender behaviour and the CSP tiers (`proxy.ts`, ADR-0017).

## Monitoring

- Sentry receives production errors (`SENTRY_DSN`).
- `GET /api/health`: `ok`, `degraded` or `down` (503). Anonymous callers only see status and timestamp; the detail needs an ADMIN session or `Authorization: Bearer <HEALTH_CHECK_TOKEN>`. `degraded` also means the site served reduced content because of a DB outage in the last 10 minutes.

## Common incidents

| Symptom | Check |
|---|---|
| Sitemap, `llms.txt` or an article `.md` did not update after a panel save | `curl -sI https://aquatechia.com/sitemap.xml`: after a save expect `MISS`/`REVALIDATED` or a low `Age`. They also regenerate on their own within 1 h. If it stays `HIT` with a large `Age`, look in the Vercel logs for `[API Blog Articles] Notice: revalidatePath(...)` (a failed revalidation is logged, never raised). Do not move the sitemap back to `/sitemap.xml` or `app/sitemap.ts` ([ARCHITECTURE.md §6](../ARCHITECTURE.md)). |
| Publishing returns 400 «no cumple el contrato de publicación» | The message lists the failing fields (usually fewer than 3 tags). Fix them in `/admin/content`. |
| Panel list or save returns 503 | Database unreachable: nothing was saved and nothing falls back to disk. Check `/api/health` and the Supabase project. |
| Vercel production build fails while regenerating indexing surfaces | Intentional when the DB is down (the previous deployment keeps serving). `ALLOW_INCOMPLETE_CONTENT=1` deploys with code articles only; remove it once the DB is back. |
| 429 on a public endpoint | Look at the limit store (PostgreSQL by default, Upstash if configured) before changing thresholds. |
| Brevo webhook rejected | It authenticates with `Authorization: Bearer <BREVO_WEBHOOK_SECRET>`; check the secret in Brevo and in Vercel. |
| Login rejected «Demasiados intentos» | Intentional: fixed 15-minute window per account and IP (SEC-002). |
