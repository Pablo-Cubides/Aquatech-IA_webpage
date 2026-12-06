import fs from "node:fs";
import path from "node:path";
import { beforeEach, describe, expect, it, vi } from "vitest";

const { revalidateMock } = vi.hoisted(() => ({ revalidateMock: vi.fn() }));
vi.mock("next/cache", () => ({ revalidatePath: revalidateMock }));

import { blogRevalidationPaths, revalidateBlogSurfaces, SITEMAP_ROUTE } from "./blog-revalidation";

describe("blogRevalidationPaths", () => {
  it("incluye página, índice, .md (ruta destino del rewrite), sitemap, llms.txt y llms-full.txt", () => {
    expect(blogRevalidationPaths([{ portal: "ia", slug: "agua" }])).toEqual([
      "/ia/blog",
      "/ia/blog/agua",
      "/md/ia/agua",
      "/seo/sitemap",
      "/llms.txt",
      "/llms-full.txt",
      "/admin/content",
    ]);
  });

  it("con varias ubicaciones (slug o portal cambiado) suma las de cada una, sin repetir", () => {
    const paths = blogRevalidationPaths([
      { portal: "ia", slug: "viejo" },
      { portal: "ambiental", slug: "nuevo" },
      { portal: "ia", slug: "viejo" },
    ]);
    expect(paths).toEqual(
      expect.arrayContaining(["/ia/blog/viejo", "/md/ia/viejo", "/ambiental/blog/nuevo", "/md/ambiental/nuevo"]),
    );
    expect(new Set(paths).size).toBe(paths.length);
    expect(paths.filter((path) => path === "/seo/sitemap")).toHaveLength(1);
  });
});

describe("revalidateBlogSurfaces", () => {
  beforeEach(() => {
    vi.clearAllMocks();
    revalidateMock.mockReset();
    vi.spyOn(console, "warn").mockImplementation(() => undefined);
  });

  it("no lanza si revalidatePath falla", () => {
    revalidateMock.mockImplementation(() => {
      throw new Error("boom");
    });
    expect(() => revalidateBlogSurfaces({ portal: "ia", slug: "agua" })).not.toThrow();
  });

  it("una ruta que falla no deja sin invalidar las demás", () => {
    revalidateMock.mockImplementation((path: string) => {
      if (path === "/seo/sitemap") throw new Error("boom");
    });
    revalidateBlogSurfaces({ portal: "ia", slug: "agua" });

    const paths = revalidateMock.mock.calls.map(([path]) => path);
    expect(paths).toEqual(expect.arrayContaining(["/seo/sitemap", "/llms.txt", "/llms-full.txt", "/md/ia/agua"]));
    expect(console.warn).toHaveBeenCalledTimes(1);
  });
});

describe("las rutas revalidadas son las que Next etiqueta (SPEC-213 T019/T020)", () => {
  const APP_DIR = path.resolve(__dirname, "../../app");
  const exists = (...segments: string[]) => fs.existsSync(path.join(APP_DIR, ...segments));
  const nextConfig = fs.readFileSync(path.resolve(__dirname, "../../../next.config.mjs"), "utf8");

  it("cada superficie de indexación es un route handler cuya carpeta coincide con la ruta revalidada", () => {
    // Next etiqueta un route handler con `_N_T_<pathname>`; revalidatePath("/x") marca exactamente esa etiqueta.
    expect(blogRevalidationPaths([{ portal: "ia", slug: "agua" }])).toEqual(
      expect.arrayContaining([SITEMAP_ROUTE, "/llms.txt", "/llms-full.txt", "/md/ia/agua"]),
    );
    expect(exists("seo", "sitemap", "route.ts")).toBe(true);
    expect(exists("llms.txt", "route.ts")).toBe(true);
    expect(exists("llms-full.txt", "route.ts")).toBe(true);
    expect(exists("md", "[portal]", "[slug]", "route.ts")).toBe(true);
  });

  it("/sitemap.xml se reescribe al handler y la ruta revalidada es el destino, no la URL pública", () => {
    expect(SITEMAP_ROUTE).toBe("/seo/sitemap");
    expect(nextConfig).toMatch(/source: "\/sitemap\.xml",\s*destination: "\/seo\/sitemap"/);
    expect(blogRevalidationPaths([])).not.toContain("/sitemap.xml");
  });

  it("nada sirve /sitemap.xml directamente: ni sitemap.ts ni app/sitemap.xml/ (en Vercel esa ruta quedó como estático del despliegue)", () => {
    for (const file of ["sitemap.ts", "sitemap.js", "sitemap.tsx"]) expect(exists(file)).toBe(false);
    expect(exists("sitemap.xml")).toBe(false);
  });

  it("los route handlers de indexación declaran Cache-Control con s-maxage y revalidate", () => {
    for (const file of [["seo", "sitemap", "route.ts"], ["llms.txt", "route.ts"], ["llms-full.txt", "route.ts"], ["md", "[portal]", "[slug]", "route.ts"]]) {
      const source = fs.readFileSync(path.join(APP_DIR, ...file), "utf8");
      expect(source, file.join("/")).toMatch(/export const revalidate = 3600/);
      expect(source, file.join("/")).toMatch(/s-maxage=3600/);
    }
  });
});
