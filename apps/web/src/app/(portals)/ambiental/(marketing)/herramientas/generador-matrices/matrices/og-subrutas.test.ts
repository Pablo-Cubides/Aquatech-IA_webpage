/** DIS-006 / B5: las subrutas de matrices declaran og:url y una imagen al compartirse. */
import { describe, expect, it } from "vitest";
import { generateMetadata } from "./[type]/page";
import { metadata as matrices } from "./page";
import { metadata as selector } from "../selector/page";

const BASE = "https://aquatechia.com/ambiental/herramientas/generador-matrices";

describe("metadatos sociales de matrices", () => {
  it.each(["leopold", "conesa", "battelle"])("%s: og:url, og:image y twitter:image", async (type) => {
    const meta = await generateMetadata({ params: Promise.resolve({ type }) } as never);
    expect(meta.openGraph?.url).toBe(`${BASE}/matrices/${type}`);
    expect(JSON.stringify(meta.openGraph?.images)).toContain("og-image-ambiental.jpg");
    expect(JSON.stringify(meta.twitter?.images)).toContain("og-image-ambiental.jpg");
  });

  it("/matrices y /selector declaran su og:url", () => {
    expect(matrices.openGraph?.url).toBe(`${BASE}/matrices`);
    expect(selector.openGraph?.url).toBe(`${BASE}/selector`);
  });
});
