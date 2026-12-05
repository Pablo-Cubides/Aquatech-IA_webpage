# SPEC-213 implementation plan

1. Add a focused spec for the newly approved admin editing scope; keep SPEC-100's historical non-goal intact.
2. Add an article editor modal for dynamic records with controlled fields for existing structured content and references. Keep CODE records read-only.
3. Keep an immutable loaded snapshot; compute the PATCH from changed fields only, show before/after previews, and allow reset before save.
4. Surface the consolidated fragment proposals by portal/slug using semantic locations, intent, proposed text, sources and rationale. Resolve candidates only against the actual loaded record; keep introduction, FAQ and section scopes distinct; show all matched fragments and allow selection when ambiguous. Remove one complete sentence by default, preserving neighbors and Markdown; allow paragraph deletion only when explicitly requested, and block unsafe sentence boundaries. Keep Portafolio figures excluded; offer the confirmed guide transition locally without saving automatically.
5. Make admin list and update paths strict PostgreSQL operations through `@ia-next/database`; return honest errors rather than disk fallback.
6. Add tests for field-level patch construction, nested content preservation, UI restrictions and API/database failure behavior.
7. Accept-all: add pure `acceptAllReviewProposals(original, draft, proposals)` that reuses the single-proposal search/apply functions in guide order against the evolving draft and returns applied ids plus skipped proposals with reasons. The modal's «Aceptar todas y guardar» runs it on the current draft (so manual edits are included and disclosed), PATCHes the changed fields once without a second confirmation, shows the applied/skipped summary, and keeps a pre-click snapshot to power «Deshacer» (PATCH of the same fields with their previous values; cleared by any later normal save).
   Replacements bind to the cue-bearing sentence by default (same rule as removals); `granularity: "paragraph"` is set explicitly per proposal, and FAQ replacements keep the question.
9. Run targeted tests, typecheck and lint; report inability to validate production DB/editor if no authorized live path is available.
