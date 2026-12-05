import { beforeEach, describe, expect, it, vi } from "vitest";

const { revalidateMock } = vi.hoisted(() => ({ revalidateMock: vi.fn() }));
vi.mock("next/cache", () => ({ revalidatePath: revalidateMock }));

import { blogRevalidationPaths, revalidateBlogSurfaces } from "./blog-revalidation";

describe("blogRevalidationPaths", () => {
  it("incluye página, índice, .md (ruta destino del rewrite), sitemap, llms.txt y llms-full.txt", () => {
    expect(blogRevalidationPaths([{ portal: "ia", slug: "agua" }])).toEqual([
      "/ia/blog",
      "/ia/blog/agua",
      "/md/ia/agua",
      "/sitemap.xml",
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
    expect(paths.filter((path) => path === "/sitemap.xml")).toHaveLength(1);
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
      if (path === "/sitemap.xml") throw new Error("boom");
    });
    revalidateBlogSurfaces({ portal: "ia", slug: "agua" });

    const paths = revalidateMock.mock.calls.map(([path]) => path);
    expect(paths).toEqual(expect.arrayContaining(["/sitemap.xml", "/llms.txt", "/llms-full.txt", "/md/ia/agua"]));
    expect(console.warn).toHaveBeenCalledTimes(1);
  });
});
