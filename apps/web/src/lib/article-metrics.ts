/**
 * Métricas del texto real de un artículo: una sola fuente para el tiempo de lectura que ve la persona y el `wordCount`
 * del JSON-LD (SPEC-213 T024, AUD-001). Antes el `wordCount` se inventaba como `readTime × 200` (3.800 declaradas para un
 * texto de 1.791 palabras) y el `readTime` guardado se desfasaba cada vez que Redacción recortaba el texto.
 */

type TextBlock = {
  title?: string;
  content?: string;
  subsections?: TextBlock[];
  callout?: { title?: string; content?: string };
};

export type CountableContent = {
  introduction?: string;
  sections?: TextBlock[];
  conclusion?: string;
};

/** Minutos de lectura = ceil(palabras / 200), la misma regla de .specify/scripts/lint-content.mjs. */
export const WORDS_PER_MINUTE = 200;

function blockStrings(block: TextBlock): string[] {
  return [block.title, block.content, block.callout?.title, block.callout?.content, ...(block.subsections ?? []).flatMap(blockStrings)].filter(
    (text): text is string => typeof text === "string",
  );
}

/** Palabras del texto publicado: introducción, secciones (con subsecciones y recuadros) y conclusión. */
export function countArticleWords(content: CountableContent | string | null | undefined): number {
  if (!content) return 0;
  const parts =
    typeof content === "string"
      ? [content]
      : [content.introduction, ...(content.sections ?? []).flatMap(blockStrings), content.conclusion].filter(
          (text): text is string => typeof text === "string",
        );
  return parts.join(" ").split(/\s+/).filter(Boolean).length;
}

/** Tiempo de lectura derivado del contenido (mínimo 1 minuto). */
export function readTimeFromContent(content: CountableContent | string | null | undefined): number {
  return Math.max(1, Math.ceil(countArticleWords(content) / WORDS_PER_MINUTE));
}
