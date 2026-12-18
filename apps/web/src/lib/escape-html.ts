/**
 * Texto importado → HTML seguro (A5, plan de cierre 2026).
 * Los informes PDF de agua y aire arman HTML con datos que vienen de archivos CSV/TXT del usuario (ubicación, nombres de
 * parámetros, unidades, fechas): se tratan como DATOS, nunca como marcado.
 */

/** Escapa `& < > " '` y convierte cualquier valor a texto. */
export function escapeHtml(value: unknown): string {
  return String(value ?? "")
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;")
    .replace(/'/g, "&#39;");
}

/** Color CSS seguro para un atributo `style`: `#rgb`, `#rrggbb` o un nombre simple; si no, `fallback`. */
export function safeCssColor(value: unknown, fallback = "#374151"): string {
  const text = typeof value === "string" ? value.trim() : "";
  return /^#(?:[0-9a-f]{3}|[0-9a-f]{6})$/i.test(text) || /^[a-z]{3,20}$/i.test(text) ? text : fallback;
}

/** Nombre de archivo sin separadores de ruta ni caracteres de control: solo letras, dígitos, guion, punto y guion bajo. */
export function safeFileNamePart(value: unknown, fallback = "muestra", maxLength = 60): string {
  const cleaned = String(value ?? "")
    .normalize("NFD")
    .replace(/[̀-ͯ]/g, "")
    .replace(/\s+/g, "-")
    .replace(/[^A-Za-z0-9._-]/g, "")
    .replace(/\.{2,}/g, ".")
    .replace(/^[.-]+|[.-]+$/g, "")
    .slice(0, maxLength);
  return cleaned || fallback;
}
