---
id: SPEC-213
title: Admin editing and editorial review for database articles
status: implementing
owner: Pablo Cubides
created: 2026-12-03
updated: 2026-12-06
---

# SPEC-213 — Admin editing and editorial review for database articles

## 1. Problem

`/admin/content` can create, pause, publish and delete dynamic blog articles, but cannot edit their saved title, excerpt or structured body. Correcting a database article currently requires a separate technical path. SPEC-100 explicitly excluded an article editing UI; this spec adds that new scope without retroactively claiming it was covered there.

## 2. Constraints

- Use the existing admin session authorization, PATCH route, Zod validation and `@ia-next/database` access.
- Edit only dynamic database articles; CODE articles remain read-only and visibly distinct.
- Preserve article structure and Markdown, including sections, subsections, callouts, images, references and untouched metadata.
- Only PATCH fields that changed; do not alter slug, dates, status or unrelated metadata as a side effect.
- Load and save from PostgreSQL for this editor. A database failure must be visible, never reported as a successful disk-fallback save.
- Keep the original loaded in the editor so changes can be reset before saving. Preview the changed fields before applying.
- Provide article-specific, fragment-level proposals for all four Redacción corrections. Each proposal must show its rationale, source links and local result (applied, missing/ambiguous semantic location, unsafe-to-delimit, or source pending); the editorial location is not an exact anchor. Search candidates only in the loaded server record; show each candidate and allow the owner to select one when ambiguous. Removals target a complete sentence unless the proposal explicitly identifies a whole paragraph; if sentence boundaries are unsafe, show the source fragment and block guided removal so the owner can refine the draft manually. Preserve neighboring text and Markdown, never save automatically, and keep unresolved proposals visible and inert. No general approval/role workflow, CMS migration, or production content changes in this implementation.
- The Portafolio secondary-source replacement in the IA implementation guide remains excluded because the column's date and fidelity were not verified. Do not enable its data or cite it in the proposal. The confirmed no-statistics transition is ready to bind locally, with save still requiring explicit owner confirmation.
- Do not use/reuse obsolete `bd-patches` bodies reconstructed from public Markdown.

## 3. Non-goals

- Editing CODE articles, slugs, publication states, publish dates, author, category, image, tags or other metadata through this editor.
- Creating a general CMS, revision history, roles, approvals or automatic publishing.
- Applying corrections to production articles in this code change.

## 4. Users

The existing ADMIN session owner reviewing and correcting dynamic articles from the admin panel.

## 5. User stories and acceptance criteria

### US-001: Edit a dynamic article safely
- Given a dynamic article listed in `/admin/content`, the administrator can edit its title, excerpt, structured introduction, section headings/body, nested subsections, callout text and references.
- The editor shows changed fields and permits restoring the loaded original before saving.
- Saving sends only modified supported fields to PATCH and leaves slug, dates, status, source and all untouched nested metadata unchanged.
- CODE articles do not offer edit controls.

### US-002: Review approved editorial corrections
- The editor shows bounded guidance for each of the four approved article corrections, scoped by portal and slug.
- Each approved correction is listed as a separate fragment proposal with semantic location, intent, proposed text, rationale and source links. Candidate fragments are resolved against the actual loaded record and shown in the panel. A unique candidate may be applied locally; for multiple candidates, the owner can choose the correct original fragment. Missing candidates are reported and left untouched; applying a selected candidate succeeds only if that exact fragment still occurs uniquely in the draft. A removal deletes one matching sentence by default and preserves neighboring sentences/Markdown; only proposals explicitly marked for whole-paragraph removal may delete a paragraph. Unsafe sentence boundaries block guided deletion.
- The administrator sees a before/after preview and explicitly confirms before PATCH. A 503 keeps the local draft intact.
- Corrections without a complete safe anchor, and changes still awaiting source/editorial confirmation, are visibly pending and have no apply action.
- No source text is generated from or copied out of obsolete `bd-patches` files.

### US-004: Accept all safe proposals in one step (owner request, 2026-12-04)
- Each article with a guide shows a visible «Aceptar todas y guardar» button. One click walks the guide in order, applies every `ready_to_bind` proposal whose candidate in the loaded original is unique and safe and still occurs uniquely in the evolving draft (same `findArticleReviewCandidates`/`applyArticleReviewProposal` logic; T011 sentence/paragraph rules unchanged), and immediately sends one PATCH with only the changed fields. By the owner's explicit decision there is no second confirmation step for this button.
- Anything not safe (missing, ambiguous, unsafe-to-delimit, pending source, or no longer unique after an earlier proposal in the same block) is never applied or guessed; it is skipped and listed with its reason in an «Aplicadas N de M / Omitidas K» summary so it can be refined by hand. If nothing is applicable, nothing is saved and the panel says so.
- Replacements follow the same granularity rule as removals (T011): by default only the sentence that contains the cues is replaced (bullet/quote markers and neighbouring sentences stay byte-identical); cues in several sentences or no delimitable sentence means ambiguous/unsafe, so it is omitted and listed. Paragraph granularity is explicit per proposal (`granularity: "paragraph"`: water short answer, model use, Cerrillos, Querétaro removal, Gartner FAQ) and applies only when that block matches uniquely. FAQ replacements keep the original question: a question sharing a block with its answer is left in place and only the answer is replaced; a separate question field or heading is never bound, and inseparable question text is unsafe.
- Unsaved manual edits already in the draft are included in the same save (not overwritten silently) and the summary states that they were included.
- Safety net instead of a confirmation: after a successful save a «Deshacer» button PATCHes the same fields back to the values loaded before the click. A failed save (e.g. 503) announces no success, shows the error and keeps the applied proposals in the local draft; a failed undo keeps the accepted version and the Deshacer button.

- Partially corrected records (T014, 2026-12-05): proposals are idempotent. A proposal whose proposed text already sits in its zone (replace), or whose cue fragment no longer appears in its zone (remove), is classified «ya aplicada» (never an error, never a blocker for the others) and is reported separately from «omitida» in the summary («Aplicadas N de M / Ya aplicadas J / Omitidas K»). Ambiguity, unsafe boundaries, pending sources and a replace with no candidate stay «omitida»: the don't-guess rule is unchanged. When every proposal is already applied the panel says «No hay nada nuevo que guardar» and sends no PATCH.
- Scope tightening (T014): the `water_footprint` alias no longer includes the generic word «agua», and section-kind proposals never match the introduction, short answer, conclusion or FAQ zones (structural evidence only: field names, the Markdown lead-in, an FAQ section title). A proposal may declare `requiredTerms` (all must appear in the candidate) to pin one paragraph among look-alikes (water «Usar un modelo»). A removal inside the FAQ (daily estimate) deletes only the personal-calculation sentence and keeps the global figure. The FAQ about litros por consulta has an approved paragraph replacement (editorial text of 2026-12-05, no links) that keeps the question.
- Rendering (T014): introduction and conclusion in the IA portal go through `renderSafeRichText` like sections and like the ambiental portal, so Markdown links in the short answer render as links (same protocol allowlist, `target="_blank" rel="noopener noreferrer"`).

- Grammar agreement (T015): replacing «Los casos de Chile y México» by «El caso de Chile» also puts a plural verb directly after the phrase in the singular («muestran» → «muestra»), so the result agrees. A separate proposal `water-conclusion-verb` repairs the already-published «El caso de Chile muestran» (delimited phrase only, conclusion zone only) and counts as «ya aplicada» once «El caso de Chile» is followed by a singular verb. «Ya aplicada» matching is whole-word so «muestra» is never taken for «muestran».
- Rendering (T015): the introduction container is a `<div>` (not `<p>`), because `renderSafeRichText` can emit `<div>`/`<pre>`; classes and `data-geo-summary` are kept.

- Saving legacy records (T016): the closed PATCH schema (SEC-002) stays closed for anything new. A problem inside `content` (an extra key, an over-long id, an old `http` image…) is tolerated only when that exact value is already stored at the same path and unchanged, so a record created under older rules can still be corrected; a new key, a changed legacy value or anything outside `content` is still a 400. The editor validates with the same function before sending: if it fails nothing is sent and the panel names the paths and rejected keys; a server 400 also shows its `issues` and `rejectedKeys` instead of a bare «Cuerpo inválido».

- Pending state on open (T017): when the editor opens, every proposal is classified against the loaded record with the same idempotent logic as accept-all. The panel shows «Nada pendiente: las N propuestas ya están en el artículo» (and the button reads «Nada pendiente» and is disabled) or «Pendientes: K» (applicable with one click / needing manual review / already applied). Already-applied proposals are grouped in a folded «Ya aplicadas (N)» block, closed by default; pending and manual-choice proposals stay visible above it.
- Guide introduction (T017): the guide article gains `guide-intro-fenomeno` (remove the orphan «Este fenómeno…» sentence, introduction only; several matches are skipped; no match means it is already applied).

- Tags and resuming (T018): the editor has an «Etiquetas» field, preloaded with the record's tags (comma separated; trimmed, no empties or case-insensitive duplicates), sent in the same PATCH of changed fields as `tags` and validated client-side with the PATCH schema (max 7, each 1–40 characters). The publication contract (SEC-004b, at least 3 tags) is NOT relaxed: when «Publicar» fails by contract the list explains what is missing («Agrega al menos 3 etiquetas…») and opens the editor.

- Indexing surfaces (T019): POST, PATCH and DELETE call one helper (`lib/services/blog-revalidation.ts`) that revalidates the portal blog index, the article page, `/md/{portal}/{slug}` (the rewrite destination of `/{portal}/blog/{slug}.md`, which is the path Next 16 tags), `/sitemap.xml`, `/llms.txt`, `/llms-full.txt` and `/admin/content`. PATCH revalidates both the stored and the updated location (slug or portal change). Each path is attempted on its own inside a try/catch, so a revalidation failure is logged and never turns a saved change into an error response.

- Sitemap as a route handler (T020): in production (Vercel) `sitemap.ts` — a metadata route answered with `Cache-Control: public, max-age=0, must-revalidate` — stayed a static deployment file (`X-Vercel-Cache: HIT`, Age > 3600) that neither `revalidate = 3600` nor `revalidatePath("/sitemap.xml")` regenerated, while `llms.txt`, `llms-full.txt` and `/md/…` (route handlers with an explicit `s-maxage` Cache-Control) did. A first fix (a route handler at `app/sitemap.xml/route.ts`) built the right headers and tags locally but production still answered `/sitemap.xml` from a static deployment file (`max-age=0`, `application/xml` without charset, `HIT`): the pathname `/sitemap.xml` itself is handled as a static asset on Vercel. `/sitemap.xml` is therefore rewritten (`next.config.mjs`, like the `.md` of each article, which does regenerate) to the handler at `app/seo/sitemap/route.ts`, and `revalidatePath` targets the rewrite destination `/seo/sitemap`, the path Next tags (`_N_T_/seo/sitemap`). The XML keeps the format Next generated (loc, ISO lastmod, changefreq, priority).

- Incident and safeguards (T021, 2026-12-05): «Aceptar todas y guardar» on `agentes-de-inteligencia-artificial-para-negocios` deleted published text (the «Fase 2» and «Fase 3» headings, the ACP/UCP bullet, the bold labels of the Harvey and PwC bullets) and left four claims uncorrected. Tests with the original article and the ten proposals as they were confirmed three binding defects of T012/T013: cues matched as substrings («acciones» inside «transacciones» made the ACP/UCP bullet a candidate); a `###` heading glued to its paragraph by a single newline became part of the replaced «sentence»; and a single generic cue («MCP», «gobernanza») was enough to match. A fourth defect, the bold label of a bullet lost when its sentence was replaced, was reproduced too. The exact production chain was NOT reproduced (see the regression test). Rules now: (1) cues (`matchTerms`, `requiredTerms`, aliases excepted) match whole words only; (2) when a proposal lists two or more `matchTerms`, at least two distinct ones must appear in the candidate; (3) a markdown heading line is never part of a replaced sentence and a bold label at the start of a bullet is kept, so a replacement can never delete a heading or a label; (4) «ya aplicada» (replace) requires the proposed text in its zone AND no remaining candidate outside it, so proposed wording present elsewhere never hides an original still in place; (5) safeguard: if the accept-all result would lose any heading, bold label or sentence that no applied proposal was bound to (`findCollateralLoss`), nothing is applied or saved, the panel lists the text that would be lost and «Aceptar todas» is disabled; (6) a guide may be `retired` (reason shown, no proposals, no accept-all): the agents guide is retired. Regression test: `article-editing.agents-regression.test.ts` with the frozen agents article and ten proposals (`__fixtures__/`).

- Two-step accept-all (T022, DIS-001): this supersedes the owner's 2026-12-04 «no second confirmation» rule of US-004, because the incident of T021 showed a one-click save can delete published text unseen. «Aceptar todas y guardar» now only prepares: it shows «Se cambiarán N frases · Se borrarán N frases (X palabras) · N no aplicables · N ya estaban», the diff per section titled «Sección N: título» (open), and a «Guardar N cambios» button that is the only save. If a whole paragraph disappears or the net deletion exceeds 5 % of the words, an amber alert gives the figure and the save stays disabled until the owner ticks an explicit confirmation. Every «ya aplicada» entry carries the passage of the article that proves it; a removal whose zone no longer exists counts only if no sentence in the article still carries the cues, otherwise it is «no aplicable» (no evidence, no green). After saving the panel keeps a «Último guardado» block (proposals applied, sections changed, link to the published article).

### US-003: Report storage truthfully
- The admin list obtains dynamic article records from PostgreSQL through `@ia-next/database`.
- A list or save database failure returns a visible error and does not fall back to disk or report a successful persistent update.

## 6. Business rules

- PATCH input remains strictly validated by the existing Zod boundary.
- Only existing editable fields (`title`, `excerpt`, `content`, `references`) are exposed in this editor.
- Article content remains the original structured JSON object; editing a nested text field must preserve siblings and unknown/unmodified properties.

## 7. Verification

- Unit tests cover patch minimization and nested-structure preservation.
- UI tests cover minimal successful PATCH with deep-structure preservation, 503 draft retention, missing/ambiguous/unsafe candidate handling, manual candidate selection, locally applied Article 4 transition, and proposal coverage. Helper tests cover introduction/FAQ/section scope isolation, sentence-level removals in mixed paragraphs, sequential corrections in one block, and unsafe-removal blocking.
- Sentence-level replacement tests cover: one claim inside a mixed paragraph keeps its neighbours, list items keep their markers, accept-all never deletes unrelated text, multi-sentence/no-boundary cues are omitted, explicit paragraph proposals replace only their block, FAQ answers are replaced without losing the question.
- Accept-all tests cover: single click applies all unique proposals with one PATCH and no confirmation; skipped proposals listed with reasons; no applicable proposal means no PATCH; 503 keeps the draft without announcing success; Deshacer restores via PATCH; interference between proposals in the same block; manual edits included and disclosed.
- Partial-record tests (T014) use a sample that reproduces the partially corrected water article, FAQs included: only the five pending proposals apply (daily estimate, model use, data center, FAQ 519 and the published conclusion verb), the other eleven are «ya aplicadas», nothing outside the targeted sentence changes, a second pass applies nothing, ambiguity still skips, and the introduction/FAQ never leak into section proposals. A source-level guard keeps the IA page rendering introduction/conclusion through `renderSafeRichText`.
- Legacy-record tests (T016) cover: the tolerated vs still-rejected cases of the PATCH validation (route and pure function), the 400 detail shown by the panel, a save that carries legacy keys unchanged, and a client-side block that sends nothing.
- State-panel tests (T017): opening shows pending vs already-applied (folded, closed), a corrected record shows «Nada pendiente» with the button disabled, ambiguous proposals stay in the visible pending list; guide-introduction tests cover the exact final text, the introduction-only scope, ambiguity and the second pass.
- Tags tests (T018): normalization, patch with only `tags`, invalid lists blocked in the client, the PATCH route (publish rejected with 2 tags, tags saved, resume accepted afterwards) and the contract explanation.
- Revalidation tests (T019): paths revalidated when publishing (POST), resuming, pausing, editing, changing the slug and deleting; the `.md` is invalidated by its destination path; nothing is revalidated when the save fails; a throwing `revalidatePath` leaves POST 201, PATCH 200 and DELETE 200, and one failing path does not skip the rest.
- Sitemap tests (T020): the handler is static with `revalidate = 3600` and an `s-maxage` Cache-Control, the XML escapes `loc` and prints ISO `lastmod`, `app/sitemap.ts` and `app/sitemap.xml/` must not exist, the rewrite `/sitemap.xml` → `/seo/sitemap` is declared, and each revalidated indexing path maps to a route handler folder.
- Status (2026-12-06): all twenty tasks are merged but the spec stays `implementing`, because US-004's guarantee was broken in production: «Aceptar todas y guardar» on the agents article removed text no proposal targeted (the «Fase 2»/«Fase 3» sections, the ACP/UCP bullet and bold labels) and left the four real corrections unapplied; the other three articles diff clean. Redacción's probable cause (not reproduced with a test): a heading and its paragraph share one block with no blank line, and the sentence-level replacement took the whole block; a proposal whose proposed text already appears in its zone is then counted as «ya aplicada». The engine fix is tracked outside this PR; move the spec to `implemented` once it is merged and a full before/after diff of the four articles is clean. Verified in production: `/sitemap.xml` answers `Cache-Control: public, max-age=3600, s-maxage=3600, stale-while-revalidate=86400` (the CDN folds `s-maxage` into `max-age=3600` for the client), `application/xml; charset=utf-8` and a prerendered `X-Vercel-Cache`. NOT verified in production: that a real panel save (publish, pause or resume) turns `/sitemap.xml` into `REVALIDATED`/`MISS` with a low `Age`; it is covered by tests with a mocked `revalidatePath` and by the Next 16 cache-tag mechanism, not by a live observation. Check it the first time the owner saves from the panel.
- API tests cover strict database failure behavior, reject CODE article edits and return CODE articles for `includeCode=true`.
- Run the full web test suite, typecheck and lint. Do not claim production persistence was verified unless the authorized server/database path is reachable; do not change production content from this implementation.
