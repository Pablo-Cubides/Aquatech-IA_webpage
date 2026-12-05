---
id: SPEC-213
title: Admin editing and editorial review for database articles
status: implementing
owner: Pablo Cubides
created: 2026-12-03
updated: 2026-12-03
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
- API tests cover strict database failure behavior, reject CODE article edits and return CODE articles for `includeCode=true`.
- Run the full web test suite, typecheck and lint. Do not claim production persistence was verified unless the authorized server/database path is reachable; do not change production content from this implementation.
