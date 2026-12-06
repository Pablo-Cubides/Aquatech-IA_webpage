"use client";
// Client-side hooks and interactive draft editing require this component to run on the client.

import { useMemo, useState } from "react";
import { AlertCircle, Check, LoaderCircle, RotateCcw, X } from "lucide-react";
import { formatInvalidBody, parseUpdateBody } from "@/lib/schemas/blog-article.zod";
import { acceptAllReviewProposals, describeGuideState, applyArticleReviewProposal, buildArticleEditPatch, findArticleReviewCandidates, normalizeTags, summarizeChanges, type ChangeSummary, type AcceptAllSkipped, type ArticleReviewCandidate, type ArticleReviewResult, type ProposalSearch } from "@/lib/admin/article-editing";
import { ARTICLE_REVIEW_GUIDES } from "@/lib/admin/article-review-guides";

export type EditableContent = {
  introduction: string;
  sections: Array<{
    id: string;
    title: string;
    content: string;
    subsections?: Array<{ id: string; title: string; content: string }>;
    image?: string;
    callout?: { type: "info" | "warning" | "success"; title: string; content: string };
    [key: string]: unknown;
  }>;
  conclusion?: string;
  [key: string]: unknown;
};

type Reference = { title: string; url: string; source: string; description?: string };
type Fields = { title: string; excerpt: string; content: EditableContent | string; references?: Reference[]; tags?: string[] };

export type EditableArticleRecord = {
  id: string;
  slug: string;
  portal: "ia" | "ambiental";
  title: string;
  excerpt: string;
  content: EditableContent | string;
  references?: Reference[];
  tags?: string[];
  source?: "AGENT" | "ADMIN" | "CODE";
};

type AcceptSummary = { applied: number; total: number; already: AcceptAllSkipped[]; skipped: AcceptAllSkipped[]; manualIncluded: boolean; saved: boolean; lostText: string[] };
type UndoSnapshot = { fields: Fields; keys: Array<keyof Fields> };
type AcceptPreview = { accepted: Fields; acceptPatch: Record<string, unknown>; applied: string[]; impact: ChangeSummary; diff: TextChange[]; acknowledged: boolean };

const toFields = (record: EditableArticleRecord): Fields => ({
  title: record.title,
  excerpt: record.excerpt,
  content: structuredClone(record.content),
  references: record.references ? structuredClone(record.references) : undefined,
  tags: record.tags ? [...record.tags] : undefined,
});

type TextChange = { path: string; before: string; after: string };

/** «Artículo.content.sections[4].content» → «Sección 4: Plan de implementación» (the owner never reads JSON paths). */
function friendlyPath(content: unknown, path: string): string {
  const field = path.replace(/^Artículo\./, "");
  if (field === "title") return "Título";
  if (field === "excerpt") return "Extracto";
  if (field.startsWith("tags")) return "Etiquetas";
  if (field.startsWith("references")) return "Referencias";
  if (field === "content") return "Contenido (Markdown)";
  if (field === "content.introduction") return "Introducción";
  if (field === "content.conclusion") return "Conclusión";
  const section = field.match(/^content\.sections\[(\d+)\](?:\.subsections\[(\d+)\])?/);
  if (section && content && typeof content === "object") {
    const sections = (content as { sections?: Array<{ title?: string; subsections?: Array<{ title?: string }> }> }).sections ?? [];
    const parent = sections[Number(section[1]) - 1];
    const base = `Sección ${section[1]}${parent?.title ? `: ${parent.title}` : ""}`;
    if (!section[2]) return base;
    return `${base} › Subsección ${section[2]}${parent?.subsections?.[Number(section[2]) - 1]?.title ? `: ${parent.subsections[Number(section[2]) - 1].title}` : ""}`;
  }
  return field;
}

function collectChanges(before: unknown, after: unknown, path: string): TextChange[] {
  if (before === after) return [];
  if (typeof before === "string" && typeof after === "string") return [{ path, before, after }];
  if (Array.isArray(before) && Array.isArray(after)) {
    return Array.from({ length: Math.max(before.length, after.length) }, (_, index) =>
      collectChanges(before[index], after[index], `${path}[${index + 1}]`),
    ).flat();
  }
  if (before && after && typeof before === "object" && typeof after === "object") {
    const keys = new Set([...Object.keys(before), ...Object.keys(after)]);
    return [...keys].flatMap((key) =>
      collectChanges(
        (before as Record<string, unknown>)[key],
        (after as Record<string, unknown>)[key],
        `${path}.${key}`,
      ),
    );
  }
  return [{ path, before: JSON.stringify(before) ?? "(vacío)", after: JSON.stringify(after) ?? "(vacío)" }];
}

function fieldClass() {
  return "mt-1 block w-full rounded-lg border border-slate-700 bg-slate-950 px-3 py-2 text-sm text-slate-100 focus:border-emerald-500 focus:outline-none";
}

export default function ArticleEditModal({
  article,
  onClose,
  onSaved,
}: {
  article: EditableArticleRecord;
  onClose: () => void;
  onSaved: (article: EditableArticleRecord) => void;
}) {
  const initial = useMemo<Fields>(() => ({
    title: article.title,
    excerpt: article.excerpt,
    content: structuredClone(article.content),
    references: article.references ? structuredClone(article.references) : undefined,
    tags: article.tags ? [...article.tags] : undefined,
  }), [article]);
  const [original, setOriginal] = useState<Fields>(() => structuredClone(initial));
  const [edited, setEdited] = useState<Fields>(() => structuredClone(initial));
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [notice, setNotice] = useState<string | null>(null);
  const [reviewResults, setReviewResults] = useState<Record<string, ArticleReviewResult>>({});
  const [proposalSearches, setProposalSearches] = useState<Record<string, ProposalSearch>>({});
  const [selectedCandidates, setSelectedCandidates] = useState<Record<string, string>>({});
  const [confirmingSave, setConfirmingSave] = useState(false);
  // Raw text while typing (so «a, » keeps its comma); cleared on blur to show the normalized list.
  const [tagsDraft, setTagsDraft] = useState<string | null>(null);
  const [acceptSummary, setAcceptSummary] = useState<AcceptSummary | null>(null);
  const [acceptedIds, setAcceptedIds] = useState<string[]>([]);
  const [undoSnapshot, setUndoSnapshot] = useState<UndoSnapshot | null>(null);
  const [acceptPreview, setAcceptPreview] = useState<AcceptPreview | null>(null);
  const [lastSaved, setLastSaved] = useState<{ labels: string[]; places: string[]; href: string } | null>(null);
  const matchedGuide = ARTICLE_REVIEW_GUIDES.find((item) => item.portal === article.portal && item.slug === article.slug);
  // A retired guide is never offered: no proposals, no «Aceptar todas» (only the reason is shown).
  const guide = matchedGuide?.retired ? undefined : matchedGuide;
  const retiredGuide = matchedGuide?.retired ? matchedGuide : undefined;
  const patch = useMemo(() => buildArticleEditPatch(original, edited), [original, edited]);
  const tagsIssue = useMemo(() => {
    if (edited.tags === undefined) return null;
    const check = parseUpdateBody({ tags: edited.tags });
    return check.success ? null : check.error.issues[0]?.message.replace(/^Too big: expected array to have <=7 items$/, "Máximo 7 etiquetas.").replace(/^Too big: expected string to have <=40 characters$/, "Cada etiqueta admite hasta 40 caracteres.").replace(/^Too small: expected string to have >=1 characters$/, "Hay una etiqueta vacía.") ?? "Etiquetas no válidas.";
  }, [edited.tags]);
  // State of every proposal against the record loaded from the server (same idempotent logic as «Aceptar todas»).
  const guideState = useMemo(() => (guide ? describeGuideState(original, guide.changes) : null), [original, guide]);
  const changes = useMemo(() => collectChanges(original, edited, "Artículo"), [original, edited]);
  const content = edited.content;

  const changeContent = (transform: (value: Fields["content"]) => Fields["content"]) => {
    setEdited((current) => ({ ...current, content: transform(current.content) }));
  };
  const changeSection = (index: number, key: "title" | "content", value: string) => {
    changeContent((current) => {
      if (typeof current === "string") return current;
      const sections = current.sections.map((section, sectionIndex) =>
        sectionIndex === index ? { ...section, [key]: value } : section,
      );
      return { ...current, sections };
    });
  };
  const searchProposal = (proposalId: string) => {
    const proposal = guide?.changes.find((item) => item.id === proposalId);
    if (!proposal) return;
    const search = findArticleReviewCandidates(original, proposal);
    setProposalSearches((current) => ({ ...current, [proposalId]: search }));
    setSelectedCandidates((current) => ({ ...current, [proposalId]: search.status === "unique" ? search.candidates[0]?.id ?? "" : "" }));
    setReviewResults((current) => ({ ...current, [proposalId]: { id: proposalId, status: search.status, matches: search.candidates.length } }));
    setNotice(null);
    setError(null);
  };
  const applyProposal = (proposalId: string) => {
    const proposal = guide?.changes.find((item) => item.id === proposalId);
    const search = proposalSearches[proposalId];
    const selectedId = selectedCandidates[proposalId];
    const candidate: ArticleReviewCandidate | undefined = search?.candidates.find((item) => item.id === selectedId);
    if (!proposal || !candidate) {
      setError("Selecciona un fragmento del registro original antes de aplicar la propuesta.");
      return;
    }
    const result = applyArticleReviewProposal(edited, proposal, candidate);
    if (!result.ok) {
      setReviewResults((current) => ({ ...current, [proposalId]: { id: proposalId, status: result.reason, matches: result.matches } }));
      setError("El fragmento original cambió o ya no aparece de forma única en el borrador; no se aplicó esta propuesta.");
      return;
    }
    setEdited(result.value as Fields);
    setReviewResults((current) => ({ ...current, [proposalId]: { id: proposalId, status: "applied", matches: 1 } }));
    setError(null);
    setNotice("Propuesta aplicada solo al borrador local. Revisa el diff; no se ha guardado nada.");
  };
  const restoreOriginal = () => {
    setEdited(structuredClone(original));
    setReviewResults({});
    setProposalSearches({});
    setSelectedCandidates({});
    setConfirmingSave(false);
    setError(null);
    setNotice("Se restauró el contenido cargado; aún no se ha guardado nada.");
  };
  // Same closed schema as the server (SEC-002), checked first: if it fails nothing is sent and the cause is shown.
  const patchArticle = async (body: Record<string, unknown>): Promise<EditableArticleRecord> => {
    const check = parseUpdateBody(body, { content: original.content });
    if (!check.success) {
      const rejectedKeys = check.error.issues.flatMap((issue) => (issue.code === "unrecognized_keys" ? [...issue.keys] : []));
      const issues = check.error.issues.slice(0, 10).map((issue) => `${issue.path.join(".") || "(raíz)"}: ${issue.message}`);
      throw new Error(`No se envió nada. ${formatInvalidBody({ error: "Cuerpo inválido", issues, rejectedKeys })}`);
    }
    const response = await fetch(`/api/admin/blog/articles/${article.id}`, {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(body),
    });
    const result = await response.json();
    if (!response.ok) throw new Error(formatInvalidBody(result));
    return result.article as EditableArticleRecord;
  };
  const save = async () => {
    if (Object.keys(patch).length === 0) return;
    setSaving(true);
    setConfirmingSave(false);
    setError(null);
    setNotice(null);
    try {
      const saved = await patchArticle(patch);
      setOriginal({
        title: saved.title,
        excerpt: saved.excerpt,
        content: structuredClone(saved.content),
        references: saved.references ? structuredClone(saved.references) : undefined,
        tags: saved.tags ? [...saved.tags] : undefined,
      });
      setEdited({
        title: saved.title,
        excerpt: saved.excerpt,
        content: structuredClone(saved.content),
        references: saved.references ? structuredClone(saved.references) : undefined,
        tags: saved.tags ? [...saved.tags] : undefined,
      });
      onSaved(saved);
      setReviewResults({});
      setProposalSearches({});
      setSelectedCandidates({});
      setUndoSnapshot(null);
      setNotice("Guardado en PostgreSQL.");
    } catch (cause) {
      setError(cause instanceof Error ? cause.message : "No se pudo guardar el artículo.");
    } finally {
      setSaving(false);
    }
  };
  // Two steps (SPEC-213 T022): «Aceptar todas» only computes and shows what would change; «Guardar N cambios» saves it.
  // Unsaved manual edits already in the draft are included in the same save and reported in the summary.
  const acceptAll = async () => {
    if (!guide || saving) return;
    const manualIncluded = Object.keys(patch).length > 0;
    const outcome = acceptAllReviewProposals(original, edited, guide.changes);
    const summary: AcceptSummary = { applied: outcome.applied.length, total: outcome.total, already: outcome.alreadyApplied, skipped: outcome.skipped, manualIncluded, saved: false, lostText: outcome.lostText };
    setConfirmingSave(false);
    setNotice(null);
    setAcceptSummary(summary);
    setAcceptPreview(null);
    // Safeguard: the run would delete text no proposal points at. Nothing is applied or saved; what would be lost is listed.
    if (outcome.lostText.length > 0) {
      setError(`No se guardó nada: aplicar las propuestas borraría ${outcome.lostText.length} fragmento(s) de texto que ninguna propuesta señala. Revisa la lista de abajo y aplica las propuestas una a una.`);
      return;
    }
    if (outcome.applied.length === 0) {
      if (outcome.skipped.length === 0) {
        setError(null);
        setNotice("No hay nada nuevo que guardar: todas las propuestas ya estaban aplicadas.");
      } else {
        setError("Ninguna propuesta nueva se puede aplicar de forma segura; no se guardó nada.");
      }
      return;
    }
    // Step 1 ends here: nothing is saved. The owner sees the summary and the diff, and only «Guardar N cambios» saves.
    const accepted = outcome.value as Fields;
    setError(null);
    setAcceptPreview({
      accepted,
      acceptPatch: buildArticleEditPatch(original, accepted),
      applied: outcome.applied,
      impact: summarizeChanges(original, accepted),
      diff: collectChanges(original, accepted, "Artículo"),
      acknowledged: false,
    });
  };
  // Step 2: the owner confirmed the preview. One save with only the changed fields.
  const saveAccepted = async () => {
    if (!acceptPreview || !acceptSummary || saving) return;
    const { accepted, acceptPatch, applied: appliedIds, diff } = acceptPreview;
    const needsAck = acceptPreview.impact.paragraphDeleted || acceptPreview.impact.deletedPercent > 5;
    if (needsAck && !acceptPreview.acknowledged) return;
    const previous = structuredClone(original);
    setError(null);
    setSaving(true);
    try {
      const saved = await patchArticle(acceptPatch);
      setOriginal(toFields(saved));
      setEdited(toFields(saved));
      onSaved(saved);
      setReviewResults({});
      setProposalSearches({});
      setSelectedCandidates({});
      setAcceptedIds(appliedIds);
      setUndoSnapshot({ fields: previous, keys: Object.keys(acceptPatch) as Array<keyof Fields> });
      setAcceptSummary({ ...acceptSummary, saved: true });
      setLastSaved({ labels: appliedIds.map((id) => guide?.changes.find((item) => item.id === id)?.label ?? id), places: [...new Set(diff.map((change) => friendlyPath(accepted.content, change.path)))], href: `/${saved.portal}/blog/${saved.slug}` });
      setAcceptPreview(null);
      setNotice("Guardado en PostgreSQL.");
    } catch (cause) {
      setEdited(accepted);
      setReviewResults(Object.fromEntries(appliedIds.map((id) => [id, { id, status: "applied" as const, matches: 1 }])));
      setError(`${cause instanceof Error ? cause.message : "No se pudo guardar el artículo."} No se guardó nada: las propuestas aplicadas quedan en el borrador local.`);
    } finally {
      setSaving(false);
    }
  };
  const undoAcceptAll = async () => {
    if (!undoSnapshot || saving) return;
    setSaving(true);
    setError(null);
    setNotice(null);
    try {
      const saved = await patchArticle(Object.fromEntries(undoSnapshot.keys.map((key) => [key, undoSnapshot.fields[key]])));
      setOriginal(toFields(saved));
      setEdited(toFields(saved));
      onSaved(saved);
      setUndoSnapshot(null);
      setAcceptedIds([]);
      setAcceptSummary(null);
      setLastSaved(null);
      setNotice("Se restauró la versión anterior y se guardó en PostgreSQL.");
    } catch (cause) {
      setError(`${cause instanceof Error ? cause.message : "No se pudo restaurar el artículo."} La versión aceptada sigue guardada; puedes reintentar Deshacer.`);
    } finally {
      setSaving(false);
    }
  };

  return (
    <div className="fixed inset-0 z-[60] flex items-center justify-center bg-black/80 p-3 backdrop-blur-sm" role="presentation">
      <section
        aria-labelledby="article-edit-title"
        aria-modal="true"
        className="flex max-h-[94vh] w-full max-w-6xl flex-col overflow-hidden rounded-2xl border border-slate-700 bg-slate-900 shadow-2xl"
        role="dialog"
      >
        <header className="flex items-start justify-between gap-4 border-b border-slate-800 p-5">
          <div>
            <h2 id="article-edit-title" className="text-xl font-bold text-white">Editar artículo dinámico</h2>
            <p className="mt-1 text-xs text-slate-400">/{article.portal}/blog/{article.slug} · solo se guardan los campos modificados</p>
          </div>
          <button type="button" onClick={onClose} aria-label="Cerrar editor" className="rounded-lg p-2 text-slate-400 hover:bg-slate-800 hover:text-white"><X className="h-5 w-5" /></button>
        </header>

        <div className="grid min-h-0 flex-1 gap-0 overflow-y-auto lg:grid-cols-[minmax(0,1fr)_350px]">
          <div className="space-y-5 p-5">
            <label className="block text-sm font-medium text-slate-200">
              Título
              <input className={fieldClass()} maxLength={200} value={edited.title} onChange={(event) => setEdited((current) => ({ ...current, title: event.target.value }))} />
            </label>
            <label className="block text-sm font-medium text-slate-200">
              Extracto
              <textarea className={fieldClass()} rows={3} maxLength={500} value={edited.excerpt} onChange={(event) => setEdited((current) => ({ ...current, excerpt: event.target.value }))} />
            </label>
            <div>
              <label className="block text-sm font-medium text-slate-200" htmlFor="article-tags">Etiquetas</label>
              <input
                id="article-tags"
                className={fieldClass()}
                placeholder="IA, agua, sostenibilidad"
                value={tagsDraft ?? (edited.tags ?? []).join(", ")}
                onChange={(event) => { setTagsDraft(event.target.value); setEdited((current) => ({ ...current, tags: normalizeTags(event.target.value) })); }}
                onBlur={() => setTagsDraft(null)}
                aria-describedby="article-tags-help"
              />
              <p id="article-tags-help" className={`mt-1 text-xs ${tagsIssue ? "text-amber-300" : "text-slate-500"}`}>
                {tagsIssue ?? `Separadas por comas. ${(edited.tags ?? []).length} de 7; para publicar se necesitan al menos 3.`}
              </p>
            </div>

            {typeof content === "string" ? (
              <label className="block text-sm font-medium text-slate-200">
                Contenido Markdown
                <p className="mt-1 text-xs font-normal text-amber-300">Este registro está guardado como Markdown de texto; se conserva el formato.</p>
                <textarea className={`${fieldClass()} font-mono`} rows={18} value={content} onChange={(event) => changeContent(() => event.target.value)} />
              </label>
            ) : (
              <div className="space-y-4">
                <label className="block text-sm font-medium text-slate-200">
                  Introducción
                  <textarea className={fieldClass()} rows={5} value={content.introduction} onChange={(event) => changeContent((current) => typeof current === "string" ? current : { ...current, introduction: event.target.value })} />
                </label>
                {content.sections.map((section, index) => (
                  <fieldset key={`${section.id}-${index}`} className="space-y-3 rounded-xl border border-slate-800 bg-slate-950/50 p-4">
                    <legend className="px-2 text-sm font-semibold text-emerald-300">Sección {index + 1}</legend>
                    <label className="block text-sm text-slate-200">Encabezado<input className={fieldClass()} value={section.title} onChange={(event) => changeSection(index, "title", event.target.value)} /></label>
                    <label className="block text-sm text-slate-200">Texto / Markdown<textarea className={`${fieldClass()} font-mono`} rows={8} value={section.content} onChange={(event) => changeSection(index, "content", event.target.value)} /></label>
                    {section.subsections?.map((subsection, subsectionIndex) => (
                      <div key={subsection.id} className="space-y-2 rounded-lg border border-slate-800 p-3">
                        <p className="text-xs font-semibold text-slate-400">Subsección {subsectionIndex + 1}</p>
                        <label className="block text-sm text-slate-200">Encabezado<input className={fieldClass()} value={subsection.title} onChange={(event) => changeContent((current) => typeof current === "string" ? current : ({ ...current, sections: current.sections.map((item, itemIndex) => itemIndex !== index ? item : ({ ...item, subsections: item.subsections?.map((sub, subIndex) => subIndex === subsectionIndex ? { ...sub, title: event.target.value } : sub) })) }))} /></label>
                        <label className="block text-sm text-slate-200">Texto / Markdown<textarea className={`${fieldClass()} font-mono`} rows={4} value={subsection.content} onChange={(event) => changeContent((current) => typeof current === "string" ? current : ({ ...current, sections: current.sections.map((item, itemIndex) => itemIndex !== index ? item : ({ ...item, subsections: item.subsections?.map((sub, subIndex) => subIndex === subsectionIndex ? { ...sub, content: event.target.value } : sub) })) }))} /></label>
                      </div>
                    ))}
                    {section.callout && (
                      <div className="space-y-2 rounded-lg border border-amber-700/50 bg-amber-950/20 p-3">
                        <p className="text-xs font-semibold text-amber-300">Recuadro destacado · {section.callout.type}</p>
                        <label className="block text-sm text-slate-200">Título<input className={fieldClass()} value={section.callout.title} onChange={(event) => changeContent((current) => typeof current === "string" ? current : ({ ...current, sections: current.sections.map((item, itemIndex) => itemIndex === index && item.callout ? { ...item, callout: { ...item.callout, title: event.target.value } } : item) }))} /></label>
                        <label className="block text-sm text-slate-200">Texto<textarea className={fieldClass()} rows={3} value={section.callout.content} onChange={(event) => changeContent((current) => typeof current === "string" ? current : ({ ...current, sections: current.sections.map((item, itemIndex) => itemIndex === index && item.callout ? { ...item, callout: { ...item.callout, content: event.target.value } } : item) }))} /></label>
                      </div>
                    )}
                    {section.image && <p className="text-xs text-slate-500">Imagen preservada: {section.image}</p>}
                  </fieldset>
                ))}
                {content.conclusion !== undefined && (
                  <label className="block text-sm font-medium text-slate-200">
                    Conclusión
                    <textarea className={fieldClass()} rows={4} value={content.conclusion} onChange={(event) => changeContent((current) => typeof current === "string" ? current : { ...current, conclusion: event.target.value })} />
                  </label>
                )}
              </div>
            )}

            <section className="space-y-3 border-t border-slate-800 pt-4">
              <div className="flex items-center justify-between">
                <h3 className="font-semibold text-slate-200">Referencias ({edited.references?.length ?? 0})</h3>
                <button type="button" className="text-xs text-emerald-300 hover:text-emerald-200" onClick={() => setEdited((current) => ({ ...current, references: [...(current.references ?? []), { title: "", url: "", source: "" }] }))}>Añadir referencia</button>
              </div>
              {(edited.references ?? []).map((reference, index) => (
                <fieldset key={`ref-${index}`} className="grid gap-2 rounded-lg border border-slate-800 p-3 sm:grid-cols-2">
                  <legend className="px-2 text-xs text-slate-400">Referencia {index + 1}</legend>
                  {(["title", "source", "url", "description"] as const).map((key) => (
                    <label key={key} className="block text-xs text-slate-400">{key === "title" ? "Título" : key === "source" ? "Fuente" : key === "url" ? "URL" : "Descripción"}
                      <input className={fieldClass()} value={reference[key] ?? ""} onChange={(event) => setEdited((current) => ({ ...current, references: (current.references ?? []).map((item, itemIndex) => itemIndex === index ? { ...item, [key]: event.target.value } : item) }))} />
                    </label>
                  ))}
                  <button type="button" className="text-left text-xs text-red-300 hover:text-red-200 sm:col-span-2" onClick={() => setEdited((current) => ({ ...current, references: (current.references ?? []).filter((_, itemIndex) => itemIndex !== index) }))}>Quitar esta referencia</button>
                </fieldset>
              ))}
            </section>
          </div>

          <aside className="space-y-4 border-t border-slate-800 bg-slate-950/60 p-5 lg:border-l lg:border-t-0">
            {retiredGuide && (
              <section role="note" aria-label="Guía retirada" className="space-y-1 rounded-xl border border-amber-800/60 bg-amber-950/20 p-4 text-xs text-amber-100">
                <p className="font-semibold uppercase tracking-wide text-amber-300">Guía de Redacción retirada</p>
                <h3 className="font-semibold text-white">{retiredGuide.title}</h3>
                <p>{retiredGuide.retired}</p>
              </section>
            )}
            {guide && (
              <section className="space-y-3 rounded-xl border border-cyan-800/60 bg-cyan-950/20 p-4">
                <div>
                  <p className="text-xs font-semibold uppercase tracking-wide text-cyan-300">Guía de Redacción</p>
                  <h3 className="mt-1 font-semibold text-white">{guide.title}</h3>
                </div>
                <div className="space-y-2 rounded-lg border border-emerald-800/60 bg-emerald-950/20 p-3">
                  {guideState && guideState.blocked.length > 0 && <div role="alert" className="space-y-1 rounded-lg border border-red-700 bg-red-950/40 p-2 text-xs text-red-100">
                    <p className="font-semibold">«Aceptar todas» está bloqueado: borraría texto que ninguna propuesta señala ({guideState.blocked.length}).</p>
                    <ul className="list-disc space-y-1 pl-4">{guideState.blocked.map((text, index) => <li key={index} className="break-words">{text.length > 160 ? `${text.slice(0, 160)}…` : text}</li>)}</ul>
                  </div>}
                  {guideState && (guideState.nothingPending
                    ? <p role="status" className="rounded-lg border border-emerald-700 bg-emerald-950/40 p-2 text-sm font-semibold text-emerald-200">Nada pendiente: las {guideState.total} propuestas ya están en el artículo.</p>
                    : <p role="status" className="rounded-lg border border-amber-700 bg-amber-950/30 p-2 text-sm font-semibold text-amber-200">Pendientes: {guideState.applicable.length + guideState.manual.length}<span className="block text-xs font-normal text-amber-100/80">{guideState.applicable.length} se aplican con un clic · {guideState.manual.length} requieren revisión manual · {guideState.already.length} ya aplicadas</span></p>)}
                  <button type="button" onClick={acceptAll} disabled={saving || guideState?.nothingPending === true || (guideState?.blocked.length ?? 0) > 0} className="inline-flex w-full items-center justify-center gap-2 rounded-lg bg-emerald-600 px-3 py-2 text-sm font-semibold text-white hover:bg-emerald-500 disabled:opacity-50">{saving && <LoaderCircle className="h-4 w-4 animate-spin" />}{guideState?.nothingPending ? "Nada pendiente" : "Aceptar todas y guardar"}</button>
                  <p className="text-[11px] text-slate-400">Prepara todas las propuestas con un único fragmento seguro y te muestra qué cambiaría y qué se borraría. No se guarda nada hasta que pulses «Guardar N cambios». Las demás se omiten y se listan abajo para revisarlas a mano. Si hay cambios manuales sin guardar, se incluyen en el mismo guardado y se avisa.</p>
                  {acceptPreview && (() => {
                    const { impact, diff, applied: appliedIds } = acceptPreview;
                    const needsAck = impact.paragraphDeleted || impact.deletedPercent > 5;
                    const count = diff.length;
                    return <div role="region" aria-label="Resumen previo al guardado" className="space-y-2 rounded-lg border border-cyan-700 bg-slate-950/70 p-3 text-xs text-slate-200">
                      <p className="font-semibold text-white">Se cambiarán {impact.changedSentences} frases · Se borrarán {impact.deletedSentences} frases ({impact.deletedWords} palabras) · {acceptSummary?.skipped.length ?? 0} no aplicables · {acceptSummary?.already.length ?? 0} ya estaban</p>
                      {acceptSummary?.manualIncluded && <p className="text-amber-200">Se incluyen también los cambios manuales que ya estaban en el borrador.</p>}
                      {needsAck && <div role="alert" className="space-y-2 rounded border border-amber-600 bg-amber-950/50 p-2 text-amber-100">
                        <p className="font-semibold">{impact.paragraphDeleted ? "Esto borra un párrafo completo" : "Esto borra una parte grande del texto"}: {impact.deletedWords} palabras ({impact.deletedPercent.toFixed(1)} % del artículo).</p>
                        <label className="flex items-start gap-2"><input type="checkbox" checked={acceptPreview.acknowledged} onChange={(event) => setAcceptPreview((current) => (current ? { ...current, acknowledged: event.target.checked } : current))} />Entiendo que se borrará ese texto y quiero guardarlo.</label>
                      </div>}
                      <div className="max-h-[40vh] space-y-2 overflow-y-auto pr-1">
                        {diff.map((change) => <details key={change.path} open className="rounded border border-slate-800 bg-slate-900 p-2">
                          <summary className="cursor-pointer font-semibold text-emerald-300">{friendlyPath(acceptPreview.accepted.content, change.path)}</summary>
                          <p className="mt-2 text-[11px] text-slate-500">Antes</p><pre className="max-h-28 overflow-auto whitespace-pre-wrap break-words rounded bg-red-950/30 p-2 text-[11px] text-red-200">{change.before}</pre>
                          <p className="mt-2 text-[11px] text-slate-500">Después</p><pre className="max-h-28 overflow-auto whitespace-pre-wrap break-words rounded bg-emerald-950/30 p-2 text-[11px] text-emerald-200">{change.after}</pre>
                        </details>)}
                      </div>
                      <div className="flex flex-wrap gap-2">
                        <button type="button" onClick={saveAccepted} disabled={saving || (needsAck && !acceptPreview.acknowledged)} className="inline-flex items-center gap-2 rounded-lg bg-emerald-600 px-3 py-2 text-sm font-semibold text-white hover:bg-emerald-500 disabled:opacity-50">{saving && <LoaderCircle className="h-4 w-4 animate-spin" />}Guardar {appliedIds.length} {appliedIds.length === 1 ? "cambio" : "cambios"}</button>
                        <button type="button" onClick={() => setAcceptPreview(null)} disabled={saving} className="rounded-lg border border-slate-700 px-3 py-2 text-sm text-slate-300">Cancelar</button>
                      </div>
                      <p className="text-[11px] text-slate-500">{count} {count === 1 ? "campo modificado" : "campos modificados"}; solo se envían los campos que cambian.</p>
                    </div>;
                  })()}
                  {lastSaved && <div role="region" aria-label="Último guardado" className="space-y-1 rounded-lg border border-emerald-700 bg-emerald-950/30 p-3 text-xs text-emerald-100">
                    <p className="font-semibold text-white">Último guardado</p>
                    {lastSaved.labels.length > 0 && <p>Propuestas aplicadas: {lastSaved.labels.join(" · ")}</p>}
                    {lastSaved.places.length > 0 && <p>Cambió: {lastSaved.places.join(" · ")}</p>}
                    <a className="text-cyan-300 underline" href={lastSaved.href} target="_blank" rel="noreferrer">Ver el artículo publicado</a>
                  </div>}
                  {acceptSummary && <div role="region" aria-label="Resumen de Aceptar todas" className="space-y-2 text-xs text-slate-200">
                    <p className="font-semibold text-white">Aplicadas {acceptSummary.applied} de {acceptSummary.total}{acceptSummary.applied > 0 && !acceptSummary.saved ? " (sin guardar)" : ""}</p>
                    {acceptSummary.manualIncluded && <p className="text-amber-200">Se incluyeron también los cambios manuales que ya estaban en el borrador.</p>}
                    {acceptSummary.already.length > 0 && <div><p className="text-emerald-200">Ya aplicadas {acceptSummary.already.length}:</p><ul className="mt-1 list-disc space-y-1 pl-4">{acceptSummary.already.map((done) => <li key={done.id}><span className="font-semibold">{done.label}</span>: {done.reason}{done.evidence && <blockquote className="mt-1 border-l-2 border-emerald-700 pl-2 text-[11px] text-slate-300">{done.evidence}</blockquote>}</li>)}</ul></div>}
                    {acceptSummary.lostText.length > 0 && <div role="alert"><p className="text-red-200">No se guardó nada. Se habría perdido este texto ({acceptSummary.lostText.length}):</p><ul className="mt-1 list-disc space-y-1 pl-4">{acceptSummary.lostText.map((text, index) => <li key={index} className="break-words">{text.length > 160 ? `${text.slice(0, 160)}…` : text}</li>)}</ul></div>}
                    {acceptSummary.skipped.length > 0 && <div><p className="text-amber-200">Omitidas {acceptSummary.skipped.length}:</p><ul className="mt-1 list-disc space-y-1 pl-4">{acceptSummary.skipped.map((skipped) => <li key={skipped.id}><span className="font-semibold">{skipped.label}</span>: {skipped.reason}</li>)}</ul></div>}
                    {undoSnapshot && acceptSummary.saved && <button type="button" onClick={undoAcceptAll} disabled={saving} className="rounded-lg border border-amber-700 px-3 py-2 text-xs font-semibold text-amber-100 hover:bg-amber-900/40 disabled:opacity-50">Deshacer</button>}
                  </div>}
                </div>
                {(() => {
                  const alreadyIds = new Set(guideState?.already.map((done) => done.id));
                  const renderProposal = (item: (typeof guide.changes)[number]) => {
                    const result = reviewResults[item.id];
                    const search = proposalSearches[item.id];
                    const candidates = search?.candidates ?? [];
                    const selectedId = selectedCandidates[item.id] ?? "";
                    const selectedCandidate = candidates.find((candidate) => candidate.id === selectedId);
                    const accepted = acceptedIds.includes(item.id);
                    const alreadyDone = alreadyIds.has(item.id) || (acceptSummary?.already.some((done) => done.id === item.id) ?? false);
                    const stateLabel = accepted ? "Aplicada y guardada" : alreadyDone ? "Ya aplicada" : result?.status === "applied" ? "Aplicado localmente" : result?.status === "missing" ? "Conflicto: fragmento no localizado" : result?.status === "ambiguous" ? `Conflicto: ${result.matches} candidatos` : result?.status === "unsafe" ? "Conflicto: no delimitable con seguridad" : result?.status === "unique" ? "Ubicación única localizada" : result?.status === "pending" || item.status === "pending_source" ? "Pendiente de fuente" : "Pendiente de vincular";
                    const tone = accepted || alreadyDone || result?.status === "applied" || result?.status === "unique" ? "text-emerald-300" : result?.status === "missing" || result?.status === "ambiguous" || result?.status === "unsafe" || result?.status === "pending" ? "text-amber-300" : "text-cyan-300";
                    return <li key={item.id} className="rounded-lg border border-slate-800 bg-slate-950/70 p-3">
                      <p className="font-semibold text-white">{item.label} <span className={tone}>{stateLabel}</span></p>
                      <p className="mt-1">{item.rationale}</p>
                      {alreadyDone && (guideState?.already.find((done) => done.id === item.id)?.evidence ?? acceptSummary?.already.find((done) => done.id === item.id)?.evidence) && <p className="mt-1 border-l-2 border-emerald-700 pl-2 text-[11px] text-slate-300"><span className="text-emerald-300">Evidencia en el artículo: </span>{guideState?.already.find((done) => done.id === item.id)?.evidence ?? acceptSummary?.already.find((done) => done.id === item.id)?.evidence}</p>}
                      <details className="mt-2 rounded border border-slate-800 p-2">
                        <summary className="cursor-pointer text-cyan-200">Ver localizador y propuesta</summary>
                        <p className="mt-2 text-[11px] text-slate-500">Localización semántica · {item.field} · {item.location}</p>
                        <p className="mt-2 text-[11px] text-slate-500">Operación: {item.intent === "remove" ? "retirar" : "reemplazar"} {item.granularity === "paragraph" ? "el párrafo completo" : "solo la oración que contiene la afirmación"}</p>
                        {item.proposedText !== undefined && <><p className="mt-2 text-[11px] text-slate-500">Texto propuesto</p><pre className="max-h-32 overflow-auto whitespace-pre-wrap break-words rounded bg-slate-900 p-2 text-[11px]">{item.proposedText}</pre></>}
                        {item.intent === "remove" && <p className="mt-2 text-[11px] text-amber-200">La vista previa mostrará el fragmento original exacto que se retiraría.</p>}
                      </details>
                      {item.sourceUrls.length > 0 && <p className="mt-2 break-all">Fuentes: {item.sourceUrls.map((source) => <a className="text-cyan-300 underline" href={source} key={source} target="_blank" rel="noreferrer">{new URL(source).hostname} </a>)}</p>}
                      {item.status === "ready_to_bind" && !accepted && result?.status !== "applied" && <button type="button" onClick={() => searchProposal(item.id)} className="mt-3 rounded-lg border border-cyan-700 px-3 py-2 text-xs font-semibold text-cyan-100 hover:bg-cyan-900/50">Buscar fragmento en el original</button>}
                      {search?.status === "missing" && <p role="note" className="mt-2 text-xs text-amber-200">Conflicto: no se encontró un fragmento candidato en la zona indicada del original cargado. No se modificó el borrador.</p>}
                      {search?.status === "pending" && <p role="note" className="mt-2 text-xs text-amber-200">Propuesta pendiente de evidencia; no se puede aplicar.</p>}
                      {(search?.status === "unsafe" || selectedCandidate?.safeToApply === false) && <p role="note" className="mt-2 text-xs text-amber-200">Conflicto: no se pudo delimitar una oración con seguridad. El fragmento original se muestra, pero la operación guiada está bloqueada; ajusta manualmente el texto del borrador para preservar el contexto.</p>}
                      {candidates.length > 0 && <fieldset className="mt-3 space-y-2 rounded-lg border border-slate-800 p-3">
                        <legend className="px-1 text-[11px] text-slate-400">{search?.status === "ambiguous" ? "Conflicto: elige el fragmento del original" : "Fragmento obtenido del original cargado"}</legend>
                        {candidates.map((candidate, index) => <label key={candidate.id} className="block cursor-pointer rounded border border-slate-800 p-2">
                          {search?.status === "ambiguous" && <span className="mb-1 flex items-center gap-2 text-[11px] text-cyan-200"><input type="radio" name={`candidate-${item.id}`} checked={selectedId === candidate.id} onChange={() => setSelectedCandidates((current) => ({ ...current, [item.id]: candidate.id }))} />Candidato {index + 1} · {candidate.path || "contenido Markdown"}</span>}
                          {search?.status === "unique" && <span className="mb-1 block text-[11px] text-slate-500">{candidate.path || "contenido Markdown"}</span>}
                          <pre className="max-h-28 overflow-auto whitespace-pre-wrap break-words text-[11px] text-slate-200">{candidate.text}</pre>
                        </label>)}
                        {result?.status !== "applied" && search?.status !== "unsafe" && <button type="button" disabled={!selectedId || selectedCandidate?.safeToApply === false} onClick={() => applyProposal(item.id)} className="rounded-lg bg-cyan-700 px-3 py-2 text-xs font-semibold text-white disabled:opacity-40">Aplicar esta propuesta al borrador</button>}
                      </fieldset>}
                    </li>;
                  };
                  const pendingItems = guide.changes.filter((item) => !alreadyIds.has(item.id));
                  const doneItems = guide.changes.filter((item) => alreadyIds.has(item.id));
                  return <>
                    {pendingItems.length > 0 && <ul aria-label="Propuestas pendientes" className="space-y-2 text-xs leading-relaxed text-slate-300">{pendingItems.map(renderProposal)}</ul>}
                    {doneItems.length > 0 && <details aria-label="Propuestas ya aplicadas" className="rounded-lg border border-emerald-900/60 p-2 text-xs text-slate-300">
                      <summary className="cursor-pointer font-semibold text-emerald-200">Ya aplicadas ({doneItems.length})</summary>
                      <ul className="mt-2 space-y-2 leading-relaxed">{doneItems.map(renderProposal)}</ul>
                    </details>}
                  </>;
                })()}
                <p className="text-[11px] text-slate-500">Los candidatos se leen del registro cargado desde el servidor. Si hay varias ubicaciones, puedes elegir el fragmento exacto del original; el diff es local y guardar siempre requiere tu confirmación explícita.</p>
              </section>
            )}

            <section className="space-y-3 rounded-xl border border-slate-800 p-4">
              <div className="flex items-center justify-between"><h3 className="font-semibold text-white">Vista previa de cambios</h3><span className="rounded-full bg-slate-800 px-2 py-0.5 text-xs text-slate-300">{changes.length}</span></div>
              {changes.length === 0 ? <p className="text-xs text-slate-500">Sin cambios pendientes.</p> : (
                <div className="max-h-[48vh] space-y-3 overflow-y-auto pr-1">
                  {changes.map((change) => <details key={change.path} className="rounded-lg border border-slate-800 bg-slate-900 p-3" open>
                    <summary className="cursor-pointer text-xs font-semibold text-emerald-300">{friendlyPath(edited.content, change.path)}</summary>
                    <p className="mt-2 text-[11px] text-slate-500">Antes</p><pre className="max-h-28 overflow-auto whitespace-pre-wrap break-words rounded bg-red-950/30 p-2 text-[11px] text-red-200">{change.before}</pre>
                    <p className="mt-2 text-[11px] text-slate-500">Propuesta</p><pre className="max-h-28 overflow-auto whitespace-pre-wrap break-words rounded bg-emerald-950/30 p-2 text-[11px] text-emerald-200">{change.after}</pre>
                  </details>)}
                </div>
              )}
            </section>
          </aside>
        </div>

        {confirmingSave && <div className="mx-5 mb-3 rounded-lg border border-amber-700 bg-amber-950/40 p-3 text-sm text-amber-100" role="alertdialog" aria-label="Confirmar guardado">
          <p>¿Confirmas guardar {changes.length} campo(s) modificado(s) en PostgreSQL? Solo se guardan los campos modificados.</p>
          <div className="mt-3 flex justify-end gap-2"><button type="button" onClick={() => setConfirmingSave(false)} className="rounded-lg border border-slate-700 px-3 py-2 text-sm">Seguir revisando</button><button type="button" onClick={save} disabled={saving} className="rounded-lg bg-emerald-600 px-3 py-2 text-sm font-semibold">Sí, guardar</button></div>
        </div>}
        {(error || notice) && <div className={`mx-5 mb-3 flex items-start gap-2 rounded-lg border p-3 text-sm ${error ? "border-red-800 bg-red-950/40 text-red-200" : "border-emerald-800 bg-emerald-950/30 text-emerald-200"}`} role={error ? "alert" : "status"}>{error ? <AlertCircle className="mt-0.5 h-4 w-4 shrink-0" /> : <Check className="mt-0.5 h-4 w-4 shrink-0" />}{error || notice}</div>}

        <footer className="flex flex-wrap justify-between gap-2 border-t border-slate-800 bg-slate-950 p-4">
          <button type="button" onClick={restoreOriginal} disabled={changes.length === 0 || saving} className="inline-flex items-center gap-2 rounded-lg border border-slate-700 px-3 py-2 text-sm text-slate-300 disabled:opacity-50"><RotateCcw className="h-4 w-4" />Restaurar original</button>
          <div className="flex gap-2">
            <button type="button" onClick={onClose} disabled={saving} className="rounded-lg border border-slate-700 px-4 py-2 text-sm text-slate-300">Cerrar</button>
            <button type="button" onClick={() => setConfirmingSave(true)} disabled={saving || changes.length === 0 || confirmingSave} className="inline-flex items-center gap-2 rounded-lg bg-emerald-600 px-4 py-2 text-sm font-semibold text-white disabled:opacity-50">{saving && <LoaderCircle className="h-4 w-4 animate-spin" />}{saving ? "Guardando…" : "Guardar cambios"}</button>
          </div>
        </footer>
      </section>
    </div>
  );
}
