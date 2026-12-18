import fs from "fs";
import path from "path";

/**
 * Acceso seguro a los archivos de normas `apps/web/data/json/<dominio>/<país>.json` (A5, plan de cierre 2026).
 * `pais` llega del visitante: se valida como un slug y se verifica que el archivo resuelto queda DENTRO de la carpeta del
 * dominio y es uno de los países que existen. Nunca se concatena directamente a una ruta.
 */

export const VALID_DOMAINS = ["agua", "calidad-aire", "residuos-solidos", "vertimientos"] as const;
export type NormsDomain = (typeof VALID_DOMAINS)[number];

export function isValidDomain(value: string): value is NormsDomain {
  return (VALID_DOMAINS as readonly string[]).includes(value);
}

/** Letras minúsculas, dígitos y guiones sueltos entre segmentos: «colombia», «estados-unidos», «union-europea». */
const COUNTRY_SLUG = /^[a-z0-9]+(?:-[a-z0-9]+)*$/;
const MAX_COUNTRY_LENGTH = 40;

export type CountryLookup =
  | { ok: true; slug: string; file: string }
  | { ok: false; status: 400 | 404; error: string };

function domainDir(domain: NormsDomain): string {
  return path.resolve(process.cwd(), "data", "json", domain);
}

/** Países disponibles para un dominio (los `.json` de su carpeta), en minúsculas. */
export function listCountries(domain: NormsDomain): string[] {
  try {
    return fs
      .readdirSync(domainDir(domain), { withFileTypes: true })
      .filter((entry) => entry.isFile() && entry.name.endsWith(".json"))
      .map((entry) => entry.name.slice(0, -".json".length));
  } catch {
    return [];
  }
}

export function resolveCountryFile(domain: NormsDomain, pais: string): CountryLookup {
  const slug = pais.trim().toLowerCase();
  if (!slug || slug.length > MAX_COUNTRY_LENGTH || !COUNTRY_SLUG.test(slug)) {
    return { ok: false, status: 400, error: "País inválido" };
  }

  const base = domainDir(domain);
  const file = path.resolve(base, `${slug}.json`);
  // Defensa en profundidad: aunque el slug ya no admite «.» ni separadores, el archivo debe quedar bajo la carpeta del dominio.
  if (!file.startsWith(base + path.sep)) {
    return { ok: false, status: 400, error: "País inválido" };
  }
  if (!listCountries(domain).includes(slug)) {
    return { ok: false, status: 404, error: `País no encontrado: ${slug}` };
  }
  return { ok: true, slug, file };
}

/** Caché con vencimiento y número máximo de entradas: al llenarse descarta la más antigua. */
export class BoundedTtlCache<T> {
  private readonly entries = new Map<string, { data: T; expiry: number }>();

  constructor(
    private readonly maxEntries: number,
    private readonly ttlMs: number,
  ) {}

  get(key: string): T | null {
    const entry = this.entries.get(key);
    if (!entry) return null;
    if (Date.now() > entry.expiry) {
      this.entries.delete(key);
      return null;
    }
    return entry.data;
  }

  set(key: string, data: T): void {
    // Reinsertar mueve la clave al final del orden de inserción (la más reciente).
    this.entries.delete(key);
    while (this.entries.size >= this.maxEntries) {
      const oldest = this.entries.keys().next().value;
      if (oldest === undefined) break;
      this.entries.delete(oldest);
    }
    this.entries.set(key, { data, expiry: Date.now() + this.ttlMs });
  }

  get size(): number {
    return this.entries.size;
  }
}
