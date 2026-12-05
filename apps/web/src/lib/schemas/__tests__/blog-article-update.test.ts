import { describe, expect, it } from "vitest";
import { describeInvalidBody, formatInvalidBody, parseUpdateBody, updateArticleSchema } from "../blog-article.zod";

const section = { id: "uno", title: "Uno", content: "Texto de la sección uno." };
const base = { introduction: "Introducción", sections: [section] };
// Forma guardada que el esquema cerrado de hoy no acepta: claves extra (raíz y sección), id largo e imagen http.
const legacy = {
  ...base,
  faqs: [{ question: "¿Qué?" }],
  sections: [{ ...section, id: "s".repeat(90), customMetadata: { keep: true }, image: "http://example.com/a.png" }],
};

describe("parseUpdateBody (SPEC-213 T016)", () => {
  it("el esquema cerrado sigue rechazando la forma heredada", () => {
    const result = updateArticleSchema.safeParse({ content: legacy });
    expect(result.success).toBe(false);
    if (result.success) return;
    const details = describeInvalidBody(result.error);
    expect(details.rejectedKeys).toEqual(expect.arrayContaining(["faqs", "customMetadata"]));
    expect(details.issues.join("\n")).toContain("content.sections.0.id");
    expect(details.issues.join("\n")).toContain("content.sections.0.image");
  });

  it("tolera lo heredado cuando es idéntico al contenido guardado, aunque cambie otro texto", () => {
    const edited = { ...legacy, sections: [{ ...legacy.sections[0], content: "Texto corregido." }] };
    const result = parseUpdateBody({ content: edited }, { content: legacy });
    expect(result).toMatchObject({ success: true, data: { content: edited } });
  });

  it("rechaza una clave nueva, un valor heredado cambiado y una sección movida", () => {
    expect(parseUpdateBody({ content: { ...legacy, sections: [{ ...legacy.sections[0], nueva: 1 }] } }, { content: legacy }).success).toBe(false);
    expect(parseUpdateBody({ content: { ...legacy, faqs: [{ question: "otra" }] } }, { content: legacy }).success).toBe(false);
    expect(parseUpdateBody({ content: { ...legacy, sections: [{ ...legacy.sections[0], id: "t".repeat(91) }] } }, { content: legacy }).success).toBe(false);
    expect(parseUpdateBody({ content: legacy }, { content: base }).success).toBe(false);
  });

  it("no tolera nada fuera de content ni sin contenido de referencia", () => {
    expect(parseUpdateBody({ content: legacy, heroImage: "javascript:x" }, { content: legacy }).success).toBe(false);
    expect(parseUpdateBody({ title: "" }, { content: legacy }).success).toBe(false);
    expect(parseUpdateBody({ content: legacy }).success).toBe(false);
    expect(parseUpdateBody({ content: legacy }, {}).success).toBe(false);
    expect(parseUpdateBody(null, { content: legacy }).success).toBe(false);
  });

  it("un valor ausente en el guardado no se considera heredado", () => {
    const withoutId = { ...base, sections: [{ title: "Uno", content: "x" }] };
    expect(parseUpdateBody({ content: withoutId }, { content: withoutId }).success).toBe(false);
  });

  it("el cuerpo válido pasa por la ruta estricta de siempre", () => {
    expect(parseUpdateBody({ content: base }, { content: base })).toMatchObject({ success: true });
    expect(parseUpdateBody({ status: "PAUSED" }).success).toBe(true);
  });
});

describe("formatInvalidBody", () => {
  it("une la causa, las rutas y las claves rechazadas", () => {
    const text = formatInvalidBody({ error: "Cuerpo inválido", issues: ["content.sections.0: Unrecognized key"], rejectedKeys: ["customMetadata"] });
    expect(text).toBe("Cuerpo inválido. Problemas: content.sections.0: Unrecognized key. Claves rechazadas: customMetadata.");
  });

  it("cae a un mensaje genérico o al error solo", () => {
    expect(formatInvalidBody({})).toBe("No se pudo guardar el artículo.");
    expect(formatInvalidBody({ error: "Cuerpo demasiado grande" })).toBe("Cuerpo demasiado grande");
    expect(formatInvalidBody({ error: 5, issues: "x", rejectedKeys: [1] })).toBe("No se pudo guardar el artículo.");
  });
});
