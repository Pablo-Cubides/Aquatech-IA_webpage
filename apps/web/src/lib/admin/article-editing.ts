import type { ArticleReviewChange } from "./article-review-guides";

export type EditableArticleFields = {
  title: string;
  excerpt: string;
  content: unknown;
  references?: unknown;
  tags?: string[];
};
export type ArticleEditPatch = Partial<Record<keyof EditableArticleFields, unknown>>;
const EDITABLE_FIELDS = ["title", "excerpt", "content", "references", "tags"] as const;

/** «a, b,  c» → ["a","b","c"]: recortadas, sin vacías ni duplicados (sin distinguir mayúsculas; gana la primera). */
export function normalizeTags(input: string): string[] {
  const seen = new Set<string>();
  const tags: string[] = [];
  for (const raw of input.split(/[,\n;]/)) {
    const tag = raw.trim().replace(/\s+/g, " ");
    const key = tag.toLocaleLowerCase("es");
    if (!tag || seen.has(key)) continue;
    seen.add(key);
    tags.push(tag);
  }
  return tags;
}

/**
 * Qué falta cuando publicar o reanudar falla por el contrato de publicación (SEC-004b). Devuelve el texto
 * para el administrador y si conviene abrir el editor. No relaja ninguna regla: solo traduce la causa.
 */
export function explainPublicationFailure(body: { error?: unknown; issues?: unknown; contract?: unknown }): { message: string; openEditor: boolean } {
  const base = typeof body.error === "string" && body.error ? body.error : "No se pudo actualizar el estado.";
  if (body.contract !== "blogArticleSchema") return { message: base, openEditor: false };
  const issues = Array.isArray(body.issues) ? body.issues.filter((item): item is string => typeof item === "string") : [];
  const hints: string[] = [];
  if (issues.some((issue) => /^tags\b/i.test(issue))) hints.push("Agrega al menos 3 etiquetas (máximo 7) en Editar → Etiquetas.");
  if (issues.some((issue) => /^excerpt\b/i.test(issue))) hints.push("Revisa el extracto en Editar.");
  const detail = issues.length ? ` Detalle: ${issues.slice(0, 5).join("; ")}.` : "";
  return { message: `No se puede publicar todavía. ${hints.length ? `${hints.join(" ")}` : "El artículo no cumple el contrato de publicación."}${detail}`, openEditor: hints.length > 0 };
}

export function buildArticleEditPatch(original: EditableArticleFields, edited: EditableArticleFields): ArticleEditPatch {
  const patch: ArticleEditPatch = {};
  for (const field of EDITABLE_FIELDS) {
    if (JSON.stringify(original[field]) !== JSON.stringify(edited[field])) patch[field] = edited[field];
  }
  return patch;
}

export type ArticleReviewCandidate = {
  id: string;
  path: string;
  text: string;
  scope: string;
  heading: boolean;
  safeToApply?: boolean;
};
export type ProposalSearch = {
  status: "unique" | "missing" | "ambiguous" | "unsafe" | "pending";
  candidates: ArticleReviewCandidate[];
};
export type ArticleReviewResult = { id: string; status: ProposalSearch["status"] | "applied"; matches?: number };
type CandidateSpan = ArticleReviewCandidate & { offset: number };
type ReplacementResult<T> = { ok: true; value: T } | { ok: false; reason: "missing" | "ambiguous"; matches: number };

const SCOPE_TERMS: Record<string, string[]> = {
  energy_transfer: ["energy", "energía", "transfer", "datos", "memoria"],
  // "agua" is deliberately absent: it appears in nearly every passage of a water article and would defeat the scope.
  water_footprint: ["huella", "footprint"],
  cooling: ["cooling", "enfriamiento", "refrigeración", "refrigeracion"],
  latin_america: ["américa", "america", "latino", "chile", "cerrillos"],
  architecture: ["arquitectura", "mcp", "protocolo"],
  use_cases: ["casos", "aplicaciones", "harvey", "glean"],
  common_errors: ["errores", "gobernanza", "deloitte", "pwc"],
  reuse: ["reúso", "reuso", "reutilización", "reutilizacion", "agua residual"],
};

function normalize(text: string): string {
  return text.normalize("NFD").replace(/[̀-ͯ]/g, "").toLowerCase();
}
function hasTerm(text: string, terms: string[]): boolean {
  const normalized = normalize(text);
  return terms.some((term) => normalized.includes(normalize(term)));
}
const WORD_CHAR = /[\p{L}\p{N}]/u;
/**
 * Cues found as WHOLE words (no substrings): «acciones» must not match «transacciones». A cue that starts or ends with a
 * letter or digit needs a non-letter, non-digit neighbour on that side; one that ends in «%» or «)» does not.
 */
function countWholeWordTerms(text: string, terms: readonly string[]): number {
  const haystack = normalize(text);
  let found = 0;
  for (const raw of terms) {
    const needle = normalize(raw).trim();
    if (!needle) continue;
    const startsWord = WORD_CHAR.test(needle[0]);
    const endsWord = WORD_CHAR.test(needle[needle.length - 1]);
    for (let index = haystack.indexOf(needle); index !== -1; index = haystack.indexOf(needle, index + 1)) {
      if (startsWord && WORD_CHAR.test(haystack[index - 1] ?? "")) continue;
      if (endsWord && WORD_CHAR.test(haystack[index + needle.length] ?? "")) continue;
      found += 1;
      break;
    }
  }
  return found;
}
function hasWord(text: string, terms: readonly string[]): boolean {
  return countWholeWordTerms(text, terms) > 0;
}
/**
 * A proposal that lists several cues needs at least two of them in the same fragment: a single generic word («MCP»,
 * «gobernanza») is not evidence that a passage is the claim being corrected.
 */
function meetsCues(text: string, terms: readonly string[]): boolean {
  return countWholeWordTerms(text, terms) >= (terms.length >= 2 ? 2 : 1);
}
const HEADING_LINE = /^[ \t]{0,3}(#{1,6}[ \t]+)(\S.*)$/;
/**
 * Splits a Markdown string into candidate blocks: paragraphs separated by blank lines, and, inside one of them, every
 * `#` heading line is its OWN heading candidate. A heading glued to its paragraph by a single line break
 * («### Fase 2: ...» + the paragraph) is therefore never part of a sentence that a proposal replaces or removes.
 */
function splitBlocks(text: string, path: string, scope: string): CandidateSpan[] {
  const parts = text.split(/(\n\s*\n+)/);
  const out: CandidateSpan[] = [];
  let offset = 0;
  let headingScope = path ? scope : "markdown introduction";
  let firstHeading = true;
  const pushBody = (start: number, end: number) => {
    const raw = text.slice(start, end);
    const leading = raw.length - raw.trimStart().length;
    const body = raw.trim();
    if (!body) return;
    out.push({ id: `${path}:${start + leading}:${body}`, path, text: body, scope: headingScope, heading: false, offset: start + leading });
  };
  for (let index = 0; index < parts.length; index += 2) {
    const raw = parts[index];
    const blockStart = offset + (raw.length - raw.trimStart().length);
    if (raw.trim()) {
      let bodyStart = -1;
      let cursor = offset;
      for (const line of raw.split("\n")) {
        const lineStart = cursor;
        cursor += line.length + 1;
        const match = line.match(HEADING_LINE);
        if (match) {
          if (bodyStart !== -1) { pushBody(bodyStart, lineStart); bodyStart = -1; }
          const headingText = line.trim();
          const start = lineStart + (line.length - line.trimStart().length);
          headingScope = !path && firstHeading && match[1].trim().length === 1
            ? `markdown introduction ${match[2]}`
            : `${scope} ${match[2]}`;
          out.push({ id: `${path}:${start}:${headingText}`, path, text: headingText, scope: headingScope, heading: true, offset: start });
        } else if (bodyStart === -1 && line.trim()) {
          bodyStart = lineStart;
        }
        firstHeading = false;
      }
      if (bodyStart !== -1) pushBody(bodyStart, offset + raw.length);
    }
    void blockStart;
    offset += raw.length + (parts[index + 1]?.length ?? 0);
  }
  return out;
}
const SENTENCE_END = /[.!?](?:["'”’)\]}*_~]*)?(?=\s|$)/gu;
/**
 * The line breaks that really separate units: a list item starts a unit, and so does any line that follows one that
 * ended a sentence or a lead-in («:»). A break inside a wrapped paragraph is not a boundary.
 */
function logicalLines(text: string): Array<{ start: number; end: number }> {
  const out: Array<{ start: number; end: number }> = [];
  let position = 0;
  for (const piece of text.split("\n")) {
    const line = { start: position, end: position + piece.length };
    position += piece.length + 1;
    if (!piece.trim()) continue;
    const previous = out[out.length - 1];
    const startsItem = LIST_MARKER.test(piece.trimStart());
    const previousText = previous ? text.slice(previous.start, previous.end).trimEnd() : "";
    // A heading line never merges with the line after it (nor the other way round), even without final punctuation.
    const boundary = !previous || startsItem || HEADING_LINE.test(piece.trim()) || HEADING_LINE.test(previousText.trim()) || /[.!?:;…]["'”’)\]}*_~]*$/u.test(previousText);
    if (boundary) out.push(line);
    else previous.end = line.end;
  }
  return out;
}
function splitSentences(candidate: CandidateSpan): { sentences: CandidateSpan[]; hasBoundary: boolean } {
  const sentences: CandidateSpan[] = [];
  const lines = logicalLines(candidate.text);
  let hasBoundary = lines.length > 1;
  for (const line of lines) {
    const content = candidate.text.slice(line.start, line.end);
    const push = (from: number, to: number) => {
      const raw = content.slice(from, to);
      const leading = raw.length - raw.trimStart().length;
      const text = raw.trim();
      if (!text) return;
      const at = line.start + from + leading;
      sentences.push({ ...candidate, id: `${candidate.id}:sentence:${at}`, text, offset: candidate.offset + at });
    };
    let start = 0;
    for (const match of content.matchAll(SENTENCE_END)) {
      const end = (match.index ?? 0) + match[0].length;
      push(start, end);
      start = end;
      while (/\s/.test(content[start] ?? "")) start += 1;
      hasBoundary = true;
    }
    push(start, content.length);
  }
  return { sentences, hasBoundary };
}
function collectCandidates(value: unknown, location: string): CandidateSpan[] {
  const out: CandidateSpan[] = [];
  const visit = (node: unknown, path: string, scope: string): void => {
    if (typeof node === "string") {
      if (/\.(id|slug|image|url|source)$/i.test(path)) return;
      const headingTarget = location.endsWith(".heading");
      const titleField = /\.(title|heading)$/i.test(path);
      if (headingTarget !== titleField) return;
      if (titleField) {
        out.push({ id: `${path}:0:${node}`, path, text: node, scope, heading: true, offset: 0 });
      } else {
        out.push(...splitBlocks(node, path, scope));
      }
      return;
    }
    if (Array.isArray(node)) {
      node.forEach((item, index) => visit(item, `${path}[${index}]`, scope));
      return;
    }
    if (node && typeof node === "object") {
      const record = node as Record<string, unknown>;
      const ownScope = [scope, record.title, record.heading].filter((part): part is string => typeof part === "string").join(" ");
      for (const [key, child] of Object.entries(record)) visit(child, path ? `${path}.${key}` : key, ownScope);
    }
  };
  visit(value, "", "");
  return out;
}
function inZone(candidate: CandidateSpan, zone: "intro" | "conclusion" | "faq"): boolean {
  const pathParts = candidate.path.split(/[.\[\]]+/).filter(Boolean);
  const hasPathPart = (pattern: RegExp) => pathParts.some((part) => pattern.test(part));
  if (zone === "intro") {
    return hasPathPart(/^(?:introduction|intro|short[_-]?answer)$/i) || /\b(?:introduction|introducci[oó]n|respuesta corta|markdown introduction)\b/i.test(candidate.scope);
  }
  if (zone === "conclusion") {
    return hasPathPart(/^(?:conclusion|final)$/i) || /\b(?:conclusi[oó]n|final)\b/i.test(candidate.scope);
  }
  return hasPathPart(/^(?:faq|faqs|frequentlyAskedQuestions|preguntasFrecuentes)$/i) || /\b(?:faq|frequently asked questions|preguntas frecuentes)\b/i.test(candidate.scope);
}
function scopeMatches(candidate: CandidateSpan, location: string): boolean {
  const [kind, scopeKey] = location.split(".");
  if (kind === "intro" || kind === "conclusion" || kind === "faq") return inZone(candidate, kind);
  if (kind !== "section") return true;
  // A body-section proposal never reaches into the introduction, the FAQ or the conclusion. Structural evidence only
  // (field names, the Markdown lead-in, an FAQ section title): a body heading that merely says "final" stays in scope.
  const structuralParts = candidate.path.split(/[.\[\]]+/).filter(Boolean);
  if (structuralParts.some((part) => /^(?:introduction|intro|short[_-]?answer|conclusion|final)$/i.test(part))) return false;
  if (/^markdown introduction/i.test(candidate.scope.trim())) return false;
  if (inZone(candidate, "faq")) return false;
  const aliases = SCOPE_TERMS[scopeKey] ?? [];
  return aliases.length > 0 && (hasTerm(`${candidate.path} ${candidate.scope}`, aliases) || hasTerm(candidate.text, aliases));
}
const LIST_MARKER = /^(?:(?:[-*+]|\d+[.)]|>)[ \t]+)+/;
const QUESTION_LEAD = /^(?:\*\*|__)?¿[^?]*\?(?:\*\*|__)?(?:[ \t]*\r?\n[ \t]*|[ \t]+)/;

function unsafeCandidate(candidate: CandidateSpan): CandidateSpan {
  return { ...candidate, id: `${candidate.id}:unsafe-boundary`, safeToApply: false };
}
// A bold label at the start of a list item («* **Etiqueta:** texto»), with the colon inside or right after the bold.
const ITEM_LABEL = /^(?:\*\*|__)(?:(?!\*\*|__)[^\n])+?:(?:\*\*|__)[ \t]*|^(?:\*\*|__)(?:(?!\*\*|__)[^\n])+?(?:\*\*|__):[ \t]*/;
// A replacement must not swallow the bullet/quote marker that precedes a sentence, nor the bold label of the item.
function withoutListMarker(sentence: CandidateSpan): CandidateSpan {
  let text = sentence.text;
  let offset = sentence.offset;
  const strip = (length: number) => { text = text.slice(length); offset += length; };
  const marker = text.match(LIST_MARKER)?.[0];
  if (marker && marker.length < text.length) strip(marker.length);
  const label = text.match(ITEM_LABEL)?.[0];
  if (label && label.length < text.length) strip(label.length);
  return text === sentence.text ? sentence : { ...sentence, text, offset };
}
// FAQ replacements keep the original question: only the answer is bound.
function faqAnswerOnly(candidate: CandidateSpan): CandidateSpan[] {
  if (candidate.heading || /\.question$/i.test(candidate.path)) return [];
  const lead = candidate.text.match(QUESTION_LEAD)?.[0];
  if (lead) {
    const answer = candidate.text.slice(lead.length);
    if (!answer.trim()) return [];
    return [{ ...candidate, id: `${candidate.id}:answer:${lead.length}`, text: answer, offset: candidate.offset + lead.length }];
  }
  return candidate.text.includes("¿") ? [unsafeCandidate(candidate)] : [candidate];
}

// Plural verbs that may follow «Los casos de Chile y México» and their singular for «El caso de Chile».
const PLURAL_TO_SINGULAR_VERB: Record<string, string> = {
  muestran: "muestra", ilustran: "ilustra", evidencian: "evidencia", demuestran: "demuestra",
  reflejan: "refleja", revelan: "revela", dejan: "deja", son: "es", han: "ha",
};
// The conclusion replacement keeps the sentence grammatical: a plural verb glued to the phrase is made singular.
function replacementFor(proposal: ArticleReviewChange, candidate: ArticleReviewCandidate): string | undefined {
  if (proposal.intent === "remove") return "";
  const proposed = proposal.proposedText;
  if (proposed === undefined || proposal.location !== "conclusion.latin_america") return proposed;
  const verb = candidate.text.match(/\s+(\p{L}+)$/u)?.[1]?.toLowerCase();
  const singular = verb ? PLURAL_TO_SINGULAR_VERB[verb] : undefined;
  return singular ? `${proposed} ${singular}` : proposed;
}

function specializeCandidate(candidate: CandidateSpan, proposal: ArticleReviewChange): CandidateSpan[] {
  // A `#` line inside a Markdown body is structure, not text: only a proposal aimed at a heading (location «….heading») may bind it.
  if (candidate.heading && !/\.(title|heading)$/i.test(candidate.path) && !proposal.location.endsWith(".heading")) return [];
  const sentenceLevel = proposal.granularity !== "paragraph";
  if (proposal.intent === "remove" && sentenceLevel) {
    const { sentences, hasBoundary } = splitSentences(candidate);
    const matching = sentences.filter((sentence) => !sentence.heading && meetsCues(sentence.text, proposal.matchTerms ?? []));
    if (!hasBoundary) return [unsafeCandidate(candidate)];
    return matching;
  }
  if (proposal.location.endsWith(".definition")) {
    return [...candidate.text.matchAll(/\([^()]*\)/g)].filter((match) => hasWord(match[0], proposal.matchTerms ?? [])).map((match) => ({
      ...candidate,
      id: `${candidate.id}:paren:${match.index}`,
      text: match[0],
      offset: candidate.offset + (match.index ?? 0),
    }));
  }
  if (proposal.location === "conclusion.latin_america") {
    // The phrase plus a directly following plural verb, so the replacement can agree in number.
    const phrase = new RegExp(String.raw`\b(?:los\s+)?casos\s+de\s+Chile\s+y\s+M[eé]xico(?:\s+(?:${Object.keys(PLURAL_TO_SINGULAR_VERB).join("|")}))?\b`, "gi");
    return [...candidate.text.matchAll(phrase)].map((match) => ({
      ...candidate,
      id: `${candidate.id}:phrase:${match.index}`,
      text: match[0],
      offset: candidate.offset + (match.index ?? 0),
    }));
  }
  if (proposal.location === "conclusion.latin_america_verb") {
    return [...candidate.text.matchAll(/\bEl\s+caso\s+de\s+Chile\s+muestran\b/g)].map((match) => ({
      ...candidate,
      id: `${candidate.id}:phrase:${match.index}`,
      text: match[0],
      offset: candidate.offset + (match.index ?? 0),
    }));
  }
  const bases = proposal.intent === "replace" && /^faq(?:\.|$)/.test(proposal.location) ? faqAnswerOnly(candidate) : [candidate];
  const bindsSentence = proposal.intent === "replace" && sentenceLevel && !proposal.location.endsWith(".heading");
  return bases.flatMap((base) => {
    if (!bindsSentence || base.heading || base.safeToApply === false) return [base];
    const { sentences, hasBoundary } = splitSentences(base);
    if (!hasBoundary) return [unsafeCandidate(base)];
    return sentences.filter((sentence) => meetsCues(sentence.text, proposal.matchTerms ?? [])).map(withoutListMarker);
  });
}

export function findArticleReviewCandidates<T extends { title: string; excerpt: string; content: unknown }>(fields: T, proposal: ArticleReviewChange): ProposalSearch {
  if (proposal.status === "pending_source") return { status: "pending", candidates: [] };
  if (proposal.field !== "content") {
    const text = fields[proposal.field];
    const candidate: ArticleReviewCandidate = { id: `${proposal.field}:0`, path: proposal.field, text, scope: proposal.field, heading: false };
    return { status: "unique", candidates: [candidate] };
  }
  const terms = proposal.matchTerms ?? [];
  if (!terms.length) return { status: "missing", candidates: [] };
  const candidates = collectCandidates(fields.content, proposal.location)
    .filter((candidate) => scopeMatches(candidate, proposal.location) && meetsCues(candidate.text, terms))
    .filter((candidate) => (proposal.requiredTerms ?? []).every((required) => hasWord(candidate.text, [required])))
    .flatMap((candidate) => specializeCandidate(candidate, proposal));
  const unsafeOnly = candidates.length > 0 && candidates.every((candidate) => candidate.safeToApply === false);
  return {
    status: candidates.length === 0 ? "missing" : unsafeOnly ? "unsafe" : candidates.length === 1 ? "unique" : "ambiguous",
    candidates: candidates.map((candidate) => ({
      id: candidate.id,
      path: candidate.path,
      text: candidate.text,
      scope: candidate.scope,
      heading: candidate.heading,
      ...(candidate.safeToApply === false ? { safeToApply: false } : {}),
    })),
  };
}

function replaceCandidateAtPath<T>(value: T, candidate: ArticleReviewCandidate, replacement: string): ReplacementResult<T> {
  let matches = 0;
  const visit = (node: unknown, path: string): unknown => {
    if (typeof node === "string") {
      if (path !== candidate.path) return node;
      if (candidate.path === "title" || candidate.path === "excerpt") {
        if (node !== candidate.text) return node;
        matches += 1;
        return replacement;
      }
      let cursor = 0;
      let found = -1;
      while ((cursor = node.indexOf(candidate.text, cursor)) !== -1) {
        matches += 1;
        if (found === -1) found = cursor;
        cursor += Math.max(candidate.text.length, 1);
      }
      if (matches !== 1 || found < 0) return node;
      let inserted = replacement;
      let end = found + candidate.text.length;
      if (!replacement) {
        if (found > 0 && /[ \t]/.test(node[found - 1])) found -= 1;
        else if (/[ \t]/.test(node[end] ?? "")) end += 1;
      }
      if (candidate.heading && /^#{1,6}\s+/.test(candidate.text) && replacement) {
        inserted = `${candidate.text.match(/^#{1,6}\s+/)?.[0] ?? ""}${replacement}`;
      }
      return `${node.slice(0, found)}${inserted}${node.slice(end)}`;
    }
    if (Array.isArray(node)) return node.map((item, index) => visit(item, `${path}[${index}]`));
    if (node && typeof node === "object") return Object.fromEntries(Object.entries(node).map(([key, child]) => [key, visit(child, path ? `${path}.${key}` : key)]));
    return node;
  };
  const updated = visit(value, "") as T;
  if (matches === 1) return { ok: true, value: updated };
  return { ok: false, reason: matches === 0 ? "missing" : "ambiguous", matches };
}

export function applyArticleReviewProposal<T extends { title: string; excerpt: string; content: unknown }>(
  fields: T,
  proposal: ArticleReviewChange,
  candidate: ArticleReviewCandidate,
): ReplacementResult<T> {
  if (proposal.status === "pending_source" || candidate.safeToApply === false) return { ok: false, reason: "missing", matches: 0 };
  const replacement = replacementFor(proposal, candidate);
  if (replacement === undefined) return { ok: false, reason: "missing", matches: 0 };
  if (proposal.field === "title" || proposal.field === "excerpt") {
    return replaceCandidateAtPath(fields, candidate, replacement);
  }
  const result = replaceCandidateAtPath(fields.content, candidate, replacement);
  if (!result.ok) return result;
  return { ok: true, value: { ...fields, content: result.value } };
}

/** `evidence` (only on «ya aplicada» entries): the fragment of the article that proves it. No evidence, no «ya aplicada». */
export type AcceptAllSkipped = { id: string; label: string; reason: string; evidence?: string };
const clip = (text: string, max = 240) => { const flat = text.replace(/\s+/g, " ").trim(); return flat.length > max ? `${flat.slice(0, max)}…` : flat; };
export type AcceptAllResult<T> = {
  value: T;
  applied: string[];
  alreadyApplied: AcceptAllSkipped[];
  skipped: AcceptAllSkipped[];
  total: number;
  /** Text the run would have removed without any proposal pointing at it. When not empty nothing is applied. */
  lostText: string[];
};

function collectStrings(value: unknown, out: string[] = []): string[] {
  if (typeof value === "string") out.push(value);
  else if (Array.isArray(value)) value.forEach((item) => collectStrings(item, out));
  else if (value && typeof value === "object") Object.values(value).forEach((item) => collectStrings(item, out));
  return out;
}
// Heading lines, bold item labels and sentences: the units whose silent loss «Aceptar todas» must never cause.
function textUnits(text: string): string[] {
  const units: string[] = [];
  for (const line of logicalLines(text)) {
    let content = text.slice(line.start, line.end).trim();
    if (HEADING_LINE.test(content)) { units.push(content); continue; }
    const marker = content.match(LIST_MARKER)?.[0];
    if (marker && marker.length < content.length) content = content.slice(marker.length);
    const label = content.match(ITEM_LABEL)?.[0];
    if (label && label.length < content.length) { units.push(label.trim()); content = content.slice(label.length); }
    let start = 0;
    for (const match of content.matchAll(SENTENCE_END)) {
      const end = (match.index ?? 0) + match[0].length;
      const sentence = content.slice(start, end).trim();
      if (sentence) units.push(sentence);
      start = end;
    }
    const tail = content.slice(start).trim();
    if (tail) units.push(tail);
  }
  return units;
}
/**
 * Safety net for «Aceptar todas»: every heading line, bold label and sentence of `before` must still be in `after`,
 * unless it lies inside a fragment that an applied proposal was bound to. Whatever else disappeared is collateral
 * damage of a wrong binding and is returned so the run can be refused instead of saved.
 */
export function findCollateralLoss(before: unknown, after: unknown, boundFragments: readonly string[]): string[] {
  const afterText = collectStrings(after).join("\n");
  const lost = new Set<string>();
  for (const text of collectStrings(before)) {
    for (const unit of textUnits(text)) {
      if (afterText.includes(unit)) continue;
      if (boundFragments.some((fragment) => fragment.includes(unit) || unit.includes(fragment))) continue;
      lost.add(unit);
    }
  }
  return [...lost];
}

export type ChangeSummary = {
  /** Sentences replaced by another one. */
  changedSentences: number;
  /** Net sentences / words that disappear (a replacement does not count as a deletion). */
  deletedSentences: number;
  deletedWords: number;
  totalWords: number;
  deletedPercent: number;
  /** A whole paragraph (blank-line separated block) is gone. */
  paragraphDeleted: boolean;
};
const wordCount = (text: string) => (text.match(/[\p{L}\p{N}]+/gu) ?? []).length;
const paragraphCount = (text: string) => text.split(/\n\s*\n/).filter((block) => block.trim()).length;
/** What a save would do to the article, in units the owner can read: changed sentences, net deleted sentences/words, whole paragraphs. */
export function summarizeChanges(before: unknown, after: unknown): ChangeSummary {
  const beforeStrings = collectStrings(before);
  const afterStrings = collectStrings(after);
  const beforeUnits = beforeStrings.flatMap(textUnits);
  const afterUnits = afterStrings.flatMap(textUnits);
  const beforeSet = new Set(beforeUnits);
  const afterSet = new Set(afterUnits);
  const removed = beforeUnits.filter((unit) => !afterSet.has(unit));
  const added = afterUnits.filter((unit) => !beforeSet.has(unit));
  const sum = (units: string[]) => units.reduce((total, unit) => total + wordCount(unit), 0);
  const totalWords = beforeStrings.reduce((total, text) => total + wordCount(text), 0);
  const deletedWords = Math.max(0, sum(removed) - sum(added));
  return {
    changedSentences: Math.min(removed.length, added.length),
    deletedSentences: Math.max(0, removed.length - added.length),
    deletedWords,
    totalWords,
    deletedPercent: totalWords > 0 ? (deletedWords / totalWords) * 100 : 0,
    paragraphDeleted: beforeStrings.reduce((total, text) => total + paragraphCount(text), 0) > afterStrings.reduce((total, text) => total + paragraphCount(text), 0),
  };
}
/**
 * True when the draft already holds the proposed text inside the proposal's own scope (same zone,
 * same section), so a proposal that shares its wording with another one (Gartner intro/FAQ) is never
 * mistaken for "done" because of the other location.
 */
// «El caso de Chile muestra» must not count as present inside «El caso de Chile muestran».
function containsWholeText(text: string, needle: string): boolean {
  for (let index = text.indexOf(needle); index !== -1; index = text.indexOf(needle, index + 1)) {
    if (!/\p{L}/u.test(text[index + needle.length] ?? "")) return true;
  }
  return false;
}
/** The passage of the article that shows a proposal is done, or null when there is none (then it is NOT «ya aplicada»). */
function proposalAlreadyApplied(fields: { title: string; excerpt: string; content: unknown }, proposal: ArticleReviewChange): string | null {
  if (proposal.intent !== "replace" || !proposal.proposedText) return null;
  if (proposal.field !== "content") return fields[proposal.field] === proposal.proposedText ? clip(proposal.proposedText) : null;
  if (proposal.location === "conclusion.latin_america_verb") {
    // End state: «El caso de Chile» already followed by a singular verb, whichever one.
    const agreed = new RegExp(String.raw`\bEl\s+caso\s+de\s+Chile\s+(?:${Object.values(PLURAL_TO_SINGULAR_VERB).join("|")})\b`);
    const hit = collectCandidates(fields.content, proposal.location).find((candidate) => scopeMatches(candidate, proposal.location) && agreed.test(candidate.text));
    return hit ? clip(hit.text) : null;
  }
  const proposed = proposal.proposedText;
  const placed = collectCandidates(fields.content, proposal.location).find((candidate) => scopeMatches(candidate, proposal.location) && containsWholeText(candidate.text, proposed));
  if (!placed) return null;
  // «Ya aplicada» needs BOTH halves: the proposed text sits in its zone AND the original fragment is gone. If something
  // that still matches the proposal's cues is not (part of) the proposed text, the original is still there and the
  // proposal is pending, however much the proposed wording also appears nearby.
  const remaining = findArticleReviewCandidates(fields, proposal).candidates.filter((candidate) => !proposed.includes(candidate.text.trim()));
  return remaining.length === 0 ? clip(placed.text) : null;
}
/** Evidence for a removal that is already done: the text now found in the proposal's zone (null when the zone does not exist). */
function zoneEvidence(fields: { content: unknown }, proposal: ArticleReviewChange): string | null {
  const hit = collectCandidates(fields.content, proposal.location).find((candidate) => scopeMatches(candidate, proposal.location) && candidate.text.trim());
  if (hit) return `La zona «${proposal.location}» ya no contiene el fragmento. Texto actual de la zona: ${clip(hit.text, 160)}`;
  // The zone itself is gone (its only mention was removed): the proof is that nowhere in the article does a sentence
  // still carry the proposal's cues.
  const terms = proposal.matchTerms ?? [];
  if (terms.length === 0) return null;
  const stillThere = collectStrings(fields.content).some((text) => textUnits(text).some((unit) => meetsCues(unit, terms)));
  return stillThere ? null : `Ninguna frase del artículo contiene ya ${terms.map((term) => `«${term}»`).join(" + ")}.`;
}

/**
 * Applies, in guide order, every proposal whose candidate is unique and safe in the loaded
 * original AND still occurs uniquely in the evolving draft. Idempotent over a partly corrected
 * record: a proposal whose end state is already in the draft is reported as "already applied"
 * (never blocks the others); anything else that is not safe is skipped with a reason and nothing is guessed.
 * Reuses the single-proposal search/apply functions unchanged.
 */
export function acceptAllReviewProposals<T extends { title: string; excerpt: string; content: unknown }>(
  original: T,
  draft: T,
  proposals: ArticleReviewChange[],
): AcceptAllResult<T> {
  let working = draft;
  const applied: string[] = [];
  const boundFragments: string[] = [];
  const alreadyApplied: AcceptAllSkipped[] = [];
  const skipped: AcceptAllSkipped[] = [];
  for (const proposal of proposals) {
    const skip = (reason: string) => skipped.push({ id: proposal.id, label: proposal.label, reason });
    const already = (reason: string, evidence: string) => alreadyApplied.push({ id: proposal.id, label: proposal.label, reason, evidence });
    if (proposal.status === "pending_source") { skip("pendiente de fuente o confirmación editorial"); continue; }
    const placedEvidence = proposalAlreadyApplied(working, proposal);
    if (placedEvidence) { already("el texto propuesto ya está en el artículo", placedEvidence); continue; }
    const search = findArticleReviewCandidates(original, proposal);
    if (search.status === "missing") {
      if (proposal.intent === "remove") {
        const evidence = zoneEvidence(working, proposal);
        if (evidence) already("el fragmento ya no aparece en la zona indicada", evidence);
        else skip("la zona indicada no existe en el artículo: no hay evidencia de que ya esté aplicada");
      } else skip("no se encontró un fragmento candidato en el original cargado");
      continue;
    }
    if (search.status === "ambiguous") { skip(`${search.candidates.length} candidatos en el original; elige el fragmento manualmente`); continue; }
    if (search.status === "unsafe") { skip("no se pudo delimitar una oración con seguridad; ajusta el texto manualmente"); continue; }
    if (search.status !== "unique") { skip("sin candidato aplicable"); continue; }
    const result = applyArticleReviewProposal(working, proposal, search.candidates[0]);
    if (!result.ok) {
      const evidence = proposal.intent === "remove" && result.reason === "missing" ? zoneEvidence(working, proposal) : null;
      if (evidence) already("el fragmento ya no aparece en el borrador", evidence);
      else skip("el fragmento ya no aparece de forma única en el borrador (lo cambió otra propuesta o una edición manual)");
      continue;
    }
    if (JSON.stringify(result.value) === JSON.stringify(working)) { already("el texto ya coincide con la propuesta", clip(search.candidates[0].text)); continue; }
    working = result.value;
    applied.push(proposal.id);
    boundFragments.push(search.candidates[0].text);
  }
  const lostText = applied.length > 0 ? findCollateralLoss((draft as { content?: unknown }).content, (working as { content?: unknown }).content, boundFragments) : [];
  if (lostText.length > 0) return { value: draft, applied: [], alreadyApplied, skipped, total: proposals.length, lostText };
  return { value: working, applied, alreadyApplied, skipped, total: proposals.length, lostText: [] };
}

export type GuideState = {
  /** Proposals whose end state is already in the loaded record. */
  already: AcceptAllSkipped[];
  /** Proposals «Aceptar todas» would apply right now with one click. */
  applicable: string[];
  /** Proposals that still need a manual choice (ambiguous, unsafe, missing candidate, pending source). */
  manual: AcceptAllSkipped[];
  total: number;
  /** Text «Aceptar todas» would delete without any proposal pointing at it (the run is refused while this is not empty). */
  blocked: string[];
  /** Nothing left to do: every proposal is already in the article. */
  nothingPending: boolean;
};

/** State of every proposal against the loaded record, with the same idempotent logic as accept-all (no changes made). */
export function describeGuideState<T extends { title: string; excerpt: string; content: unknown }>(record: T, proposals: ArticleReviewChange[]): GuideState {
  const outcome = acceptAllReviewProposals(record, record, proposals);
  return {
    already: outcome.alreadyApplied,
    applicable: outcome.applied,
    manual: outcome.skipped,
    total: outcome.total,
    blocked: outcome.lostText,
    nothingPending: outcome.applied.length === 0 && outcome.skipped.length === 0 && outcome.lostText.length === 0,
  };
}

export type TextReplacement = { find: string; replace: string };
export function replaceUniqueText<T>(value: T, replacement: TextReplacement): ReplacementResult<T> {
  let matches = 0;
  const visit = (node: unknown): unknown => {
    if (typeof node === "string") {
      const count = replacement.find ? node.split(replacement.find).length - 1 : 0;
      matches += count;
      return count === 1 ? node.replace(replacement.find, replacement.replace) : node;
    }
    if (Array.isArray(node)) return node.map(visit);
    if (node && typeof node === "object") return Object.fromEntries(Object.entries(node).map(([key, child]) => [key, visit(child)]));
    return node;
  };
  const updated = visit(value) as T;
  if (matches === 1) return { ok: true, value: updated };
  return { ok: false, reason: matches === 0 ? "missing" : "ambiguous", matches };
}
