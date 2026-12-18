---
id: SPEC-216
title: IRCA only with the complete basic analysis (A3)
status: implementing
owner: Pablo Cubides
created: 2026-12-18
updated: 2026-12-18
---

# SPEC-216 — IRCA only with the complete basic analysis (A3)

## 1. Problem

The water-quality calculator returned «IRCA 0 %, Sin riesgo» for a sample with only pH 7, and its monthly average dropped incomplete samples without saying so. The WQI/DWQI cards showed an «excellent, fit for consumption without restrictions» category over a handful of parameters. Rigor's sheet RIG-013 (2026-12-18) fixes the acceptance rules; this spec records them. The law behind the IRCA is Res. 2115/2007 (arts. 1, 13–15; Cuadros 6, 7, 11, 12), consulted on 2026-12-18 and in force; the decree that would replace Decree 1575 is still a draft.

## 2. Constraints

- Demanding the six basic analyses (turbiedad, color aparente, pH, cloro residual libre, coliformes totales, *E. coli*) is a rule of the tool resting on art. 1, art. 14 par. and Cuadros 11–12, not a literal sentence of the resolution; the interface says so.
- The rural mode of Res. 622/2020 is NOT part of this spec (Rigor still has to close the definition of «zona rural»).
- A censored result that cannot be decided counts as missing; a measured zero is a value, never a missing datum.
- Conesa: only the documentation copies change (`guides-data.ts`, `tool-specs.ts`); `matrices.ts` is untouched.

## 3. Non-Goals

Rural mode (Res. 622), Giardia/Cryptosporidium population thresholds, the editorial article `calculadora-irca-calidad-agua`, Excel input (B7), the two copies of `matrices.ts` and their default value 1 for absent attributes (noted for later).

## 4. User Stories and acceptance criteria

### US-001 — No IRCA without the basic analysis
With fewer than the six basics decidable the result is «Sin IRCA ordinario» with the list of what is missing, the observed values outside their limit (with article), and no number, level, colour or scale. Sole exception: IRCA = 100 by the paragraph of art. 13, with a coverage warning.

### US-002 — Disinfectant
Total chlorine is rejected as free chlorine; another disinfectant is «caso no cubierto». The manual form asks which disinfectant was used.

### US-003 — Monthly IRCA
When some samples of the month have no ordinary IRCA the month reads «parcial X % sobre N de M muestras», is not classified with Cuadro 7, and lists the excluded samples with the reason.

### US-004 — Coverage before risk
Card and PDF show the coverage line before the risk level; «Sin riesgo» is never a headline «apta» (the Cuadro 7 phrase appears quoted and attributed, only with the six basics); no green or check on an incomplete or partial result; the PDF carries the coverage in the header of every sheet, the base phrase and the dated validity note.

### US-005 — WQI / DWQI
«Calculado sobre N de M parámetros del método»; below the tool's minimum (4, a tool criterion) no value or category; the category texts no longer say «apta» or «sin restricciones».

### US-006 — Conesa documentation
`guides-data.ts` and `tool-specs.ts` give the formula with AC once and the thresholds Irrelevante <25, Moderado 25–50, Severo 50–75, Crítico >75.

### US-007 — Excel input (B7)
The calculator accepts `.xlsx` as well as `.csv` and `.txt` (RIG-013 T17: the same data gives the same IRCA in the three). Only values are read: no formulas or macros run (`.xlsm` and `.xls` are refused, the VBA project is not read, a formula cell enters with its stored value or empty). The workbook is validated at the boundary with Zod (≤ 5 MB, ≤ 5000 rows, ≤ 30 columns, ≤ 20 sheets, sheet «Datos» or the first, required columns fecha / ubicacion / parametro / valor, cells ≤ 200 characters). Dates show as dd/mm/aaaa (es-CO). No new dependency: `xlsx` 0.20.3 was already in the project and `pnpm audit` is clean.
