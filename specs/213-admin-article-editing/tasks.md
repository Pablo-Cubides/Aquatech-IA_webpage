# SPEC-213 tasks

- [x] T001 — Record the new admin article-editing scope separately from SPEC-100.
- [x] T002 — Implement a structured editor for dynamic articles and retain CODE read-only behavior.
- [x] T003 — Add bounded editorial guidance and before/after preview with reset.
- [x] T004 — Make listing and saving truthful PostgreSQL operations.
- [x] T005 — Implement fragment-level proposals with unique-anchor results, visible pending items, and explicit save confirmation.
- [x] T006 — Cover local PATCH success/deep preservation, 503 draft retention, conflicts, proposal coverage, and GET `includeCode=true`.
- [x] T007 — Run full web tests, typecheck and lint on the initial version.
- [x] T008 — Replace exact-anchor guidance with the consolidated semantic proposals for all four articles and resolve them only against the loaded record.
- [x] T009 — Verify proposal coverage, unique/missing/ambiguous binding, local diff, explicit PATCH confirmation, typecheck, lint and full web tests.
- [x] T010 — Show original-record candidates per proposal, allow local selection when ambiguous, and cover the flow with focused tests.
- [x] T011 — Isolate intro/FAQ/section scopes; remove sentence-level fragments without losing neighboring context; block unsafe removals.
- [x] T012 — «Aceptar todas y guardar»: one-click apply of all unique/safe proposals with a single PATCH, skipped-proposal summary, no-op when nothing applies, manual edits included and disclosed, «Deshacer» snapshot restore, and tests.
- [x] T013 — Bind replacements to the cue-bearing sentence (explicit `granularity: "paragraph"` per proposal; FAQ keeps its question); omit multi-sentence/unsafe cases from accept-all; tests for mixed paragraphs, list items, paragraph proposals and FAQ.
- [x] T014 — Make «Aceptar todas» work on partially corrected records: idempotent proposals with «ya aplicada» separated from «omitida», tighter scopes (`water_footprint` alias, section vs intro/FAQ/conclusion, `requiredTerms`), daily-estimate removal inside the FAQ, approved FAQ replacement for litros por consulta, introduction/conclusion links rendered in the IA portal, and tests with a partial water sample.
- [x] T015 — Grammar agreement in the water conclusion (`water-conclusion` makes the verb singular, new `water-conclusion-verb` repairs «El caso de Chile muestran», whole-word «ya aplicada») and render the IA introduction in a `<div>` instead of `<p>`.
- [x] T016 — «Aceptar todas y guardar» returned 400 «Cuerpo inválido» on a stored record the closed PATCH schema rejects: show the server's `issues`/`rejectedKeys`, validate client-side first (nothing sent on failure), and tolerate unchanged legacy values inside `content` only (`parseUpdateBody`).
- [x] T017 — Show pending state on open (`describeGuideState`): «Nada pendiente»/«Pendientes: K», disabled button, folded «Ya aplicadas (N)» block; add `guide-intro-fenomeno` for the guide introduction.
- [x] T018 — Edit tags in the editor (`tags` in the PATCH, client-validated) and explain/route to the editor when publishing fails by the 3-tag contract; the contract is unchanged.
- [x] T019 — Revalidate the indexing surfaces (`/sitemap.xml`, `/llms.txt`, `/llms-full.txt`, `/md/{portal}/{slug}`) together with the article page and blog index on every create, edit, pause, resume and delete; the previous slug/portal is revalidated too; a failed revalidation never fails the save.
- [x] T020 — `/sitemap.xml` is a rewrite (`next.config.mjs`) to a route handler outside the metadata path (`app/seo/sitemap/route.ts`, static + `revalidate = 3600` + `s-maxage`), and `revalidatePath` targets the destination `/seo/sitemap`, so the sitemap is actually regenerated in production (a handler at `app/sitemap.xml/` was still served as a static deployment file); the entries live in `lib/seo/sitemap-entries.ts`.
- [x] T021 — Defect of T012/T013 (incident of 2026-12-05 on the agents article): whole-word cue matching, ≥2 distinct cues when a proposal lists several, heading lines and bold bullet labels never part of a replaced sentence, stricter «ya aplicada», collateral-loss safeguard in «Aceptar todas» (`findCollateralLoss`, nothing saved and the lost text listed), `retired` guides (agents guide retired), and a regression test with the frozen agents article and ten proposals.
- [x] T022 — «Aceptar todas» in two steps (DIS-001): the first click only shows the summary («Se cambiarán N frases · Se borrarán N frases (X palabras) · N no aplicables · N ya estaban») and the diff per section with its title (open by default); only «Guardar N cambios» saves. A whole deleted paragraph or more than 5 % of the text shows an amber warning with the figure and needs an explicit checkbox. «Ya aplicada» carries the article fragment that proves it (no evidence, not counted). No «PATCH» on screen; the contradictory texts are gone. After saving, a «Último guardado» block keeps what changed and the link to the published article.

> Keep the spec in `implementing` until the change is reviewed and merged; production articles are not modified by this implementation.
