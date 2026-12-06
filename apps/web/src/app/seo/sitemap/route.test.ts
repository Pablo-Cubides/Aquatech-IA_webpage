import { describe, expect, it, vi } from "vitest";

vi.mock("@/lib/seo/sitemap-entries", async (importOriginal) => ({
  ...(await importOriginal<typeof import("@/lib/seo/sitemap-entries")>()),
  buildSitemapEntries: async () => [
    { url: "https://example.test/", changeFrequency: "daily", priority: 1 },
    { url: "https://example.test/ia/blog/a&b", lastModified: new Date("2026-11-15T05:00:00.000Z"), changeFrequency: "monthly", priority: 0.7 },
  ],
}));

import { GET, dynamic, revalidate } from "./route";

describe("GET /seo/sitemap, servido como /sitemap.xml (SPEC-213 T020)", () => {
  it("es un route handler estático con revalidación horaria, como llms.txt", () => {
    expect(dynamic).toBe("force-static");
    expect(revalidate).toBe(3600);
  });

  it("responde XML con Cache-Control que lleva s-maxage (no el max-age=0 de las rutas de metadatos)", async () => {
    const response = await GET();
    expect(response.status).toBe(200);
    expect(response.headers.get("content-type")).toMatch(/^application\/xml/);
    expect(response.headers.get("cache-control")).toBe("public, max-age=3600, s-maxage=3600, stale-while-revalidate=86400");
  });

  it("emite urlset con loc escapado, lastmod ISO, changefreq y priority", async () => {
    const xml = await (await GET()).text();
    expect(xml.startsWith('<?xml version="1.0" encoding="UTF-8"?>\n<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">')).toBe(true);
    expect(xml).toContain("<loc>https://example.test/</loc>\n<changefreq>daily</changefreq>\n<priority>1</priority>");
    expect(xml).toContain("<loc>https://example.test/ia/blog/a&amp;b</loc>\n<lastmod>2026-11-15T05:00:00.000Z</lastmod>");
    expect(xml).not.toContain("<lastmod></lastmod>");
    expect(xml.trimEnd().endsWith("</urlset>")).toBe(true);
  });
});
