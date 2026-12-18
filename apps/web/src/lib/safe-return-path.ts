/**
 * Retorno de autenticación solo a rutas internas (A5, plan de cierre 2026).
 *
 * `callbackUrl` (parámetro de la URL) y `auth_return_url` (almacenamiento local) son datos que el visitante o un tercero
 * puede escribir: usarlos tal cual en `router.replace` permitiría llevar a un sitio externo tras un error de inicio de sesión.
 * Solo se admite una ruta que empieza por «/», no por «//» ni «/\», sin caracteres de control (los navegadores ignoran
 * tabuladores y saltos de línea, y «/\t/evil.com» se leería como «//evil.com») y sin barras invertidas.
 */

const MAX_LENGTH = 2048;
const CONTROL_CHARS = /[\u0000-\u001f\u007f]/;

/** Devuelve la ruta si es interna y segura; si no, `null`. No acepta URL absolutas. */
export function internalPathOrNull(value: unknown): string | null {
  if (typeof value !== "string") return null;
  if (value.length === 0 || value.length > MAX_LENGTH) return null;
  if (!value.startsWith("/")) return null;
  if (value.startsWith("//") || value.startsWith("/\\")) return null;
  if (value.includes("\\")) return null;
  if (CONTROL_CHARS.test(value)) return null;
  return value;
}

/**
 * Como `internalPathOrNull`, pero una URL absoluta del MISMO origen (la que guardaba `AuthModal` con `window.location.href`)
 * se reduce a su ruta, búsqueda y ancla. Una URL de otro origen no se admite.
 */
export function sameOriginPathOrNull(value: unknown, origin: string): string | null {
  const direct = internalPathOrNull(value);
  if (direct) return direct;
  if (typeof value !== "string" || !/^https?:\/\//i.test(value) || value.length > MAX_LENGTH || CONTROL_CHARS.test(value)) return null;
  try {
    const url = new URL(value);
    if (url.origin !== origin) return null;
    return internalPathOrNull(`${url.pathname}${url.search}${url.hash}`);
  } catch {
    return null;
  }
}

/**
 * Destino de /auth/error: la ruta interna del parámetro `callbackUrl`; si falta, es «/» o no es interna, la guardada en el
 * navegador (`auth_return_url`); si tampoco sirve, «/». Se le añade `auth_error`, conservando el ancla al final.
 */
export function authErrorRedirect(input: { callbackUrl: unknown; storedUrl: unknown; error: string | null; origin: string }): string {
  const fromParam = sameOriginPathOrNull(input.callbackUrl, input.origin);
  const target = fromParam && fromParam !== "/" ? fromParam : (sameOriginPathOrNull(input.storedUrl, input.origin) ?? "/");
  const hashAt = target.indexOf("#");
  const beforeHash = hashAt === -1 ? target : target.slice(0, hashAt);
  const hash = hashAt === -1 ? "" : target.slice(hashAt);
  const separator = beforeHash.includes("?") ? "&" : "?";
  return `${beforeHash}${separator}auth_error=${encodeURIComponent(input.error || "unknown")}${hash}`;
}
