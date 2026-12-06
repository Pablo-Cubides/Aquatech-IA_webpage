import { blogArticleBaseSchema, blogArticleSchema } from "@ia-next/contracts";
import type { BlogArticle } from "@ia-next/contracts";
import { z } from "zod";

/**
 * Artículos migrados de PostgreSQL al repositorio (SPEC-214) que se publicaron ANTES de que el contrato exigiera 3-7
 * etiquetas (SEC-004b): traen solo dos (`<categoría-canónica>` y `IA`/`AMBIENTAL`). Esas etiquetas se ven en el artículo y
 * alimentan `keywords` del JSON-LD, así que la migración las conserva tal cual (cero cambios para el lector y los motores).
 *
 * Esta lista solo puede ENCOGER: cuando Redacción añada la tercera etiqueta de un artículo, se quita su slug de aquí y el
 * contrato canónico vuelve a aplicarse íntegro (lo exige `migrated-legacy.test.ts`). Ningún artículo nuevo entra en ella.
 */
export const MIGRATED_WITH_SHORT_TAGS: readonly string[] = [
  "agentes-de-inteligencia-artificial-para-negocios",
  "chatgpt-gemini-claude-para-empresas",
  "disfraz-halloween-inteligencia-artificial",
  "guia-practica-implementacion-ia-empresas",
  "que-es-un-modelo-de-lenguaje",
  "como-leer-informe-laboratorio-agua-parametros",
  "como-predecir-riesgos-de-calidad-del-agua-con-turbidez-ph-cloro-residual-e-irca",
  "gestion-ambiental-empresarial-colombia",
  "humedales-artificiales-aguas-residuales",
  "plan-de-contingencia-sequia-industria-colombia",
  "software-gestion-ambiental-agua",
  "tratamiento-de-aguas-residuales-industriales-en-colombia",
];

// Es el contrato canónico con una sola diferencia: se aceptan 1-7 etiquetas en lugar de 3-7.
const migratedShortTagsSchema = blogArticleBaseSchema
  .extend({
    tags: z
      .array(z.string().min(1, "Tag cannot be an empty string").max(40, "Tag must not exceed 40 characters"))
      .min(1, "Must have at least 1 tag")
      .max(7, "Must have at most 7 tags"),
  })
  .refine((article) => !article.dateModified || article.dateModified >= article.date, {
    message: "dateModified cannot be earlier than date",
    path: ["dateModified"],
  });

/** Valida un artículo migrado: el contrato canónico, salvo la regla de 3 etiquetas para los slugs de `MIGRATED_WITH_SHORT_TAGS`. */
export function parseMigratedArticle(raw: unknown): BlogArticle {
  const slug = typeof raw === "object" && raw !== null ? (raw as { slug?: unknown }).slug : undefined;
  if (typeof slug === "string" && MIGRATED_WITH_SHORT_TAGS.includes(slug)) return migratedShortTagsSchema.parse(raw);
  return blogArticleSchema.parse(raw);
}
