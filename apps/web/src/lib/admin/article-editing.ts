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
function splitBlocks(text: string, path: string, scope: string): CandidateSpan[] {
  const parts = text.split(/(\n\s*\n+)/);
  const out: CandidateSpan[] = [];
  let offset = 0;
  let headingScope = path ? scope : "markdown introduction";
  let firstHeading = true;
  for (let index = 0; index < parts.length; index += 2) {
    const raw = parts[index];
    const leading = raw.length - raw.trimStart().length;
    const block = raw.trim();
    if (block) {
      const start = offset + leading;
      const match = block.match(/^(#{1,6}\s+)(.+)$/);
      if (match) {
        headingScope = !path && firstHeading && match[1].length === 1
          ? `markdown introduction ${match[2]}`
          : `${scope} ${match[2]}`;
        firstHeading = false;
        out.push({ id: `${path}:${start}:${block}`, path, text: block, scope: headingScope, heading: true, offset: start });
      } else {
        firstHeading = false;
        out.push({ id: `${path}:${start}:${block}`, path, text: block, scope: headingScope, heading: false, offset: start });
      }
    }
    offset += raw.length + (parts[index + 1]?.length ?? 0);
  }
  return out;
}
function splitSentences(candidate: CandidateSpan): { sentences: CandidateSpan[]; hasBoundary: boolean } {
  const sentenceEnd = /[.!?](?:["'”’)\]}*_~]*)?(?=\s|$)/gu;
  const sentences: CandidateSpan[] = [];
  let start = 0;
  let hasBoundary = false;
  for (const match of candidate.text.matchAll(sentenceEnd)) {
    const end = (match.index ?? 0) + match[0].length;
    const raw = candidate.text.slice(start, end);
    const leading = raw.length - raw.trimStart().length;
    const text = raw.trim();
    if (text) {
      sentences.push({ ...candidate, id: `${candidate.id}:sentence:${start + leading}`, text, offset: candidate.offset + start + leading });
    }
    start = end;
    while (/\s/.test(candidate.text[start] ?? "")) start += 1;
    hasBoundary = true;
  }
  const tail = candidate.text.slice(start);
  const leading = tail.length - tail.trimStart().length;
  const text = tail.trim();
  if (text) sentences.push({ ...candidate, id: `${candidate.id}:sentence:${start + leading}`, text, offset: candidate.offset + start + leading });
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
// A replacement must not swallow the bullet/quote marker that precedes a sentence.
function withoutListMarker(sentence: CandidateSpan): CandidateSpan {
  const marker = sentence.text.match(LIST_MARKER)?.[0];
  if (!marker || marker.length >= sentence.text.length) return sentence;
  return { ...sentence, text: sentence.text.slice(marker.length), offset: sentence.offset + marker.length };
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
  const sentenceLevel = proposal.granularity !== "paragraph";
  if (proposal.intent === "remove" && sentenceLevel) {
    const { sentences, hasBoundary } = splitSentences(candidate);
    const matching = sentences.filter((sentence) => hasTerm(sentence.text, proposal.matchTerms ?? []));
    if (!hasBoundary) return [unsafeCandidate(candidate)];
    return matching;
  }
  if (proposal.location.endsWith(".definition")) {
    return [...candidate.text.matchAll(/\([^()]*\)/g)].filter((match) => hasTerm(match[0], proposal.matchTerms ?? [])).map((match) => ({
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
    return sentences.filter((sentence) => hasTerm(sentence.text, proposal.matchTerms ?? [])).map(withoutListMarker);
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
    .filter((candidate) => scopeMatches(candidate, proposal.location) && hasTerm(candidate.text, terms))
    .filter((candidate) => (proposal.requiredTerms ?? []).every((required) => hasTerm(candidate.text, [required])))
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

export type AcceptAllSkipped = { id: string; label: string; reason: string };
export type AcceptAllResult<T> = { value: T; applied: string[]; alreadyApplied: AcceptAllSkipped[]; skipped: AcceptAllSkipped[]; total: number };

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
function proposalAlreadyApplied(fields: { title: string; excerpt: string; content: unknown }, proposal: ArticleReviewChange): boolean {
  if (proposal.intent !== "replace" || !proposal.proposedText) return false;
  if (proposal.field !== "content") return fields[proposal.field] === proposal.proposedText;
  if (proposal.location === "conclusion.latin_america_verb") {
    // End state: «El caso de Chile» already followed by a singular verb, whichever one.
    const agreed = new RegExp(String.raw`\bEl\s+caso\s+de\s+Chile\s+(?:${Object.values(PLURAL_TO_SINGULAR_VERB).join("|")})\b`);
    return collectCandidates(fields.content, proposal.location).some((candidate) => scopeMatches(candidate, proposal.location) && agreed.test(candidate.text));
  }
  const proposed = proposal.proposedText;
  return collectCandidates(fields.content, proposal.location).some((candidate) => scopeMatches(candidate, proposal.location) && containsWholeText(candidate.text, proposed));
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
  const alreadyApplied: AcceptAllSkipped[] = [];
  const skipped: AcceptAllSkipped[] = [];
  for (const proposal of proposals) {
    const skip = (reason: string) => skipped.push({ id: proposal.id, label: proposal.label, reason });
    const already = (reason: string) => alreadyApplied.push({ id: proposal.id, label: proposal.label, reason });
    if (proposal.status === "pending_source") { skip("pendiente de fuente o confirmación editorial"); continue; }
    if (proposalAlreadyApplied(working, proposal)) { already("el texto propuesto ya está en el artículo"); continue; }
    const search = findArticleReviewCandidates(original, proposal);
    if (search.status === "missing") {
      if (proposal.intent === "remove") already("el fragmento ya no aparece en la zona indicada");
      else skip("no se encontró un fragmento candidato en el original cargado");
      continue;
    }
    if (search.status === "ambiguous") { skip(`${search.candidates.length} candidatos en el original; elige el fragmento manualmente`); continue; }
    if (search.status === "unsafe") { skip("no se pudo delimitar una oración con seguridad; ajusta el texto manualmente"); continue; }
    if (search.status !== "unique") { skip("sin candidato aplicable"); continue; }
    const result = applyArticleReviewProposal(working, proposal, search.candidates[0]);
    if (!result.ok) {
      if (proposal.intent === "remove" && result.reason === "missing") already("el fragmento ya no aparece en el borrador");
      else skip("el fragmento ya no aparece de forma única en el borrador (lo cambió otra propuesta o una edición manual)");
      continue;
    }
    if (JSON.stringify(result.value) === JSON.stringify(working)) { already("el texto ya coincide con la propuesta"); continue; }
    working = result.value;
    applied.push(proposal.id);
  }
  return { value: working, applied, alreadyApplied, skipped, total: proposals.length };
}

export type GuideState = {
  /** Proposals whose end state is already in the loaded record. */
  already: AcceptAllSkipped[];
  /** Proposals «Aceptar todas» would apply right now with one click. */
  applicable: string[];
  /** Proposals that still need a manual choice (ambiguous, unsafe, missing candidate, pending source). */
  manual: AcceptAllSkipped[];
  total: number;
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
    nothingPending: outcome.applied.length === 0 && outcome.skipped.length === 0,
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
