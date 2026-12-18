/**
 * DIS-006 / B5: toda imagen /images/og/*.jpg que declara el código debe existir en public/ y medir 1200x630.
 * (Seis páginas de IA declaraban archivos que daban 404 al compartirlas.)
 */
import fs from "node:fs";
import path from "node:path";
import { describe, expect, it } from "vitest";

const WEB = path.resolve(__dirname, "../../../..");
const SRC = path.join(WEB, "src");

function walk(dir: string, out: string[] = []): string[] {
  for (const entry of fs.readdirSync(dir, { withFileTypes: true })) {
    if (entry.name === "node_modules" || entry.name === "__tests__") continue;
    const full = path.join(dir, entry.name);
    if (entry.isDirectory()) walk(full, out);
    else if (/\.(tsx?|mdx?)$/.test(entry.name) && !/\.test\./.test(entry.name)) out.push(full);
  }
  return out;
}

function jpegSize(file: string): { width: number; height: number } {
  const buf = fs.readFileSync(file);
  let i = 2;
  while (i < buf.length) {
    if (buf[i] !== 0xff) { i += 1; continue; }
    const marker = buf[i + 1];
    if (marker >= 0xc0 && marker <= 0xcf && marker !== 0xc4 && marker !== 0xc8 && marker !== 0xcc) {
      return { height: buf.readUInt16BE(i + 5), width: buf.readUInt16BE(i + 7) };
    }
    i += 2 + buf.readUInt16BE(i + 2);
  }
  throw new Error(`No se pudo leer el tamaño de ${file}`);
}

describe("imágenes OG declaradas en el código", () => {
  const declared = new Set<string>();
  for (const file of walk(SRC)) {
    for (const match of fs.readFileSync(file, "utf8").matchAll(/\/images\/og\/[a-z0-9-]+\.jpg/g)) declared.add(match[0]);
  }

  it("hay al menos las 6 de IA declaradas", () => {
    expect(declared.size).toBeGreaterThanOrEqual(6);
  });

  it.each([...declared])("%s existe, es JPEG de 1200x630 y pesa ≤ 120 KB", (url) => {
    const file = path.join(WEB, "public", url);
    expect(fs.existsSync(file)).toBe(true);
    expect(fs.statSync(file).size).toBeLessThanOrEqual(120 * 1024);
    expect(jpegSize(file)).toEqual({ width: 1200, height: 630 });
  });
});
