---
id: SPEC-214
title: Published articles live in the repository
status: implementing
owner: Pablo Cubides
created: 2026-12-06
updated: 2026-12-06
---

# SPEC-214 — Published articles live in the repository

## 1. Problem

Fourteen of the 25 published articles lived only in PostgreSQL (`BlogPost`) and won over code. Correcting one meant editing a database row from `/admin/content`, by hand, with no review, no diff and no history; the owner decided on 2026-12-06 that he must not apply corrections by hand and that agents apply them through pull requests (ING-ART-REPO). A change to an article should be a PR: Redacción edits a file, Rigor checks the figures, the coordinator merges.

## 2. Constraints (the decision)

- **Repository first.** Every published article is a file `apps/web/src/lib/articles/<portal>/<slug>.ts` registered in `articles/index.ts` and validated by `blogArticleSchema`. For a slug that is in that registry, **code wins over the database** (it used to be the opposite). A database row with the same slug is hidden and not served.
- **PostgreSQL stays for new work.** Drafts and articles that are born in the panel or through the agent API keep living in `BlogPost` until someone moves them into the repository.
- **Read-only panel for repository articles.** `/admin/content` lists them (source «Código TS») with «Este artículo se gestiona en el repositorio» and no edit, pause, resume or delete controls. The admin API refuses `PATCH` (edit, publish, resume, pause, rename into a repository slug) and `POST` (the create is an upsert and would overwrite) with `409` and that reason.
- **Migration is a zero-change move.** The 14 articles that were public on 2026-12-06 were exported read-only from the production database and written with their exact text, Markdown, tags, category, date, excerpt, image, author, references and FAQ. `readTime` is stored as the value the site already derived from the content (policy of SPEC-213 T024). No `dateModified` is added (the database articles had none, and one would change `dateModified` in the JSON-LD).
- **Not migrated:** the retired slug (`como-implementar-ia-en-una-empresa`), the archived article, and the four scheduled articles with a future date (a code article ignores `status` and dates, so moving them would publish them early). Those stay in the database until their date; the day each one goes public it is moved to the repository with the same recipe.
- **Two-tag exception, shrinking only.** 12 of the 14 were published before SEC-004b with two tags (`<category-slug>` and `IA`/`AMBIENTAL`). Those tags are visible on the page and feed `keywords`, so they are kept. `lib/articles/migrated-legacy.ts` accepts 1–7 tags for exactly those 12 slugs and nothing else; the contract is unchanged for every other article. When Redacción adds the third tag of one, its slug leaves the list (a test forces it).

## 3. Non-goals

- Correcting any content (RIGOR-004 and the editorial proposals are a separate content PR after this one).
- Removing the panel, the agent API or the database rows. The shadowed rows stay as they are; deleting them is optional clean-up.
- Changing the contract (`blogArticleSchema`), the categories or the tags.

## 4. User Stories and acceptance criteria

As the coordinator I want a content correction to be a reviewed pull request, not a hand edit in the panel, so that the owner never applies corrections by hand.

1. The 14 migrated articles pass `blogArticleSchema` (12 of them through the two-tag exception) and appear once in each list, in the same order as before.
2. Zero change for readers and engines: the rendered text of each migrated article (HTML, `.md`, `llms-full.txt`), the sitemap, `llms.txt`, the JSON-LD (`wordCount`, `articleSection`, dates, keywords), the metadata and the category pages are identical in the pull request preview and in production (0 changed sentences). The proof is attached to the PR.
3. For a slug in the registry, `getArticle`, `getArticleSync`, `getAllArticles`, `getAllArticlesStrict` and the indexing surfaces serve the code version even if the database says otherwise, and keep serving it with the database down.
4. The admin API answers `409` «Este artículo se gestiona en el repositorio…» to `PATCH` on a row whose slug is in the registry (edit, publish, resume, pause, rename) and to a `POST` with such a slug; new drafts keep working. The panel shows the same note and no write controls.
5. Docs say where articles live and how a content change is made (ARCHITECTURE.md, `docs/domain/article-sources-census.md`, `docs/MASTER_DOCUMENTATION.md`, CLAUDE.md).

## 5. Content workflow after this spec

1. Redacción edits `apps/web/src/lib/articles/<portal>/<slug>.ts` (or creates it with `pnpm content:new <portal> <slug>`) on a branch and opens a PR.
2. Rigor checks every figure and source in the diff.
3. The coordinator merges; Vercel deploys. No hand edits in the panel for these articles.
4. A new article may still be drafted in the panel or through the agent API; when it is final it is moved into the repository by the same recipe and its database row becomes a shadow.
