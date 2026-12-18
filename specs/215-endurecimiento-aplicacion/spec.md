---
id: SPEC-215
title: Application hardening of the closing plan (A5)
status: implementing
owner: Pablo Cubides
created: 2026-12-18
updated: 2026-12-18
---

# SPEC-215 — Application hardening of the closing plan (A5)

## 1. Problem

The audit behind the 2026 closing plan flagged six application areas where input that a visitor (or a third party) controls reaches something that trusts it: a country name used to build a file path, client-IP headers a client can write on Vercel, a post-login return URL, imported text pasted into report HTML, a JSON API without security headers, and a delete route that ignored the repository-first rule. They are reasons to harden, not six demonstrated incidents; each is closed with a regression test that uses fictitious data.

## 2. Constraints

- No behaviour change for legitimate use: every real country and sector keeps working, a legitimate return path keeps returning, a normal sample keeps printing the same report.
- Validate at the boundary and keep the rule in one place (`lib/norms-data.ts`, `lib/safe-return-path.ts`, `lib/escape-html.ts`); do not trust a header or a parameter because it is "usually" set by the platform.
- AquaQuiz open mode is NOT touched here (it goes with D1); it is only noted.
- The two apps are separate services (apps/web, apps/api); each keeps its own copy of the client-IP helper, each with its own test.

## 3. Non-Goals

- Rate-limit policy, CORS decisions per route, CSP of apps/web, or the visor-difusion tool's own in-memory limiter (`getClientIp` there still reads `x-forwarded-for`; it is a separate tool and is listed as a follow-up).
- Deleting the database rows that a repository article now shadows (the DELETE guard also blocks that; see T006).

## 4. User Stories and acceptance criteria

### US-001 — Country and sector are data, not paths
`/api/normas` and `/api/sectores` accept `pais` only as a lowercase slug (`^[a-z0-9]+(-[a-z0-9]+)*$`, max 40) that is one of the `.json` files of the domain folder, and the resolved path must stay under `data/json/<domain>/` (`path.resolve` + separator-terminated prefix). `sector` accepts `[A-Za-z0-9_-]{1,80}`. Malformed input is `400`, a well-formed unknown country or sector is `404`. The response cache holds at most 100 entries for 15 minutes.

### US-002 — Client IP only from what the platform sets
`getClientIP` (web and api) no longer reads `cf-connecting-ip` or `true-client-ip`. On Vercel (`VERCEL=1` or `VERCEL_ENV`) it reads `x-vercel-forwarded-for`, then `x-real-ip` and `x-forwarded-for`, all overwritten by the platform. Elsewhere forwarded headers are read only with `TRUST_PROXY_HEADERS=true`.

### US-003 — Auth return only to internal paths
`/auth/error` returns to `callbackUrl` or the stored `auth_return_url` only if it is an internal path (starts with `/`, not `//` or `/\`, no backslash or control characters); a same-origin absolute URL is reduced to its path; anything else returns to `/`. `AuthModal` stores the path, not the full URL.

### US-004 — Imported text is data in the water and air reports
Every value that comes from an imported file is escaped before it enters the report HTML; category colours are validated; `printReport` builds the document through the DOM (no `document.write`); the logo has no inline `onerror`; the downloaded file name is sanitised.

### US-005 — API security headers
`apps/api/next.config.mjs` sets `poweredByHeader: false` and the headers `X-Content-Type-Options`, `X-Frame-Options`, `Referrer-Policy`, `Strict-Transport-Security`, `Permissions-Policy`, a `default-src 'none'` CSP and `X-XSS-Protection: 0` on every route.

### US-006 — A repository article is not deleted from the API
`DELETE /api/admin/blog/articles/[id]` answers `409` (`repository_managed`) for a `code_…` id and for a database row whose slug lives in the repository, as `PATCH` does. A draft that only lives in the database is still deletable.
