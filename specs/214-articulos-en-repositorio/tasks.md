# SPEC-214 tasks

- [x] T001 — Read-only export of `blog_posts` (through `@ia-next/database`, TLS verified, nothing printed or committed); confirm it is production by comparing slugs and titles with the production sitemap and `llms-full.txt`.
- [x] T002 — Write the 14 public, non-retired articles as registry files with their exact content; register them first in each portal list (publishedAt descending) so ties keep their order; `readTime` = the value the site already derived.
- [x] T003 — `migrated-legacy.ts`: contract exception for the 12 two-tag articles, shrinking only (test).
- [x] T004 — Flip precedence in `blog-articles.ts` (`isManagedInRepository`, `codeArticle`, `composeArticles`): code wins; the database no longer sits in front of a registry slug.
- [x] T005 — Admin API: `409` on `PATCH` and `POST` for repository slugs; the list hides shadowed rows and shows the code version; panel note «Este artículo se gestiona en el repositorio».
- [x] T006 — Tests: precedence, admin guards, two-tag exception; adapt contract, JSON-LD, llms and frozen-hash tests to the new set of code articles.
- [x] T007 — Zero-change proof, production vs the PR build (74 checks, 0 changed sentences), attached to the PR as a comment.
- [x] T008 — Docs: ARCHITECTURE.md, census, MASTER_DOCUMENTATION, README. The CLAUDE.md line («Corregir un artículo publicado…») is proposed in the PR body: the harness refused the edit to that file, so it needs the owner's or coordinator's hand.
