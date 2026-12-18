# SPEC-215 tasks

- [x] T001 — A5-a: `lib/norms-data.ts` (slug + list + `path.resolve` prefix + bounded cache) used by `/api/normas` and `/api/sectores`; sector pattern; tests with fictitious traversal inputs.
- [x] T002 — A5-b: `getClientIP` in apps/web and apps/api trusts only the platform header (Vercel) or `TRUST_PROXY_HEADERS=true`; `cf-connecting-ip` / `true-client-ip` dropped; tests in both apps.
- [x] T003 — A5-c: `lib/safe-return-path.ts` used by `/auth/error`; `AuthModal` stores the path; open-redirect tests.
- [x] T004 — A5-d: `lib/escape-html.ts` applied to the water and air PDF/print reports; no `document.write`, no inline handlers; tests with fictitious payloads.
- [x] T005 — A5-e: security headers and `poweredByHeader: false` in `apps/api/next.config.mjs`; test.
- [x] T006 — A5-f: `DELETE` guard (409) for repository articles; tests. Side effect: the database rows that a repository article shadows can no longer be deleted through the API (clean-up, if wanted, is a separate authorised step).
- [ ] T007 — Follow-ups, not done here: AquaQuiz open mode (D1); the visor-difusion `getClientIp`; confirm in Vercel that the system environment variables (`VERCEL`) are exposed to the runtime.
