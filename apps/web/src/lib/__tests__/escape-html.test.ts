import { describe, expect, it } from "vitest";
import { escapeHtml, safeCssColor, safeFileNamePart } from "../escape-html";

describe("escapeHtml (A5)", () => {
  it("escapa los cinco caracteres que abren marcado o atributos", () => {
    expect(escapeHtml(`<img src=x onerror="alert('1')">&`)).toBe("&lt;img src=x onerror=&quot;alert(&#39;1&#39;)&quot;&gt;&amp;");
  });
  it("convierte números y vacíos a texto sin lanzar", () => {
    expect(escapeHtml(7.5)).toBe("7.5");
    expect(escapeHtml(null)).toBe("");
    expect(escapeHtml(undefined)).toBe("");
  });
});

describe("safeCssColor (A5)", () => {
  it("admite #hex y nombres simples", () => {
    expect(safeCssColor("#ef4444")).toBe("#ef4444");
    expect(safeCssColor("#abc")).toBe("#abc");
    expect(safeCssColor("red")).toBe("red");
  });
  it("rechaza lo que cierra el atributo style o añade CSS", () => {
    for (const evil of [`red;background:url(javascript:1)`, `#fff" onload="x`, "expression(1)", "url(x)", "", null, 3]) {
      expect(safeCssColor(evil, "#111111")).toBe("#111111");
    }
  });
});

describe("safeFileNamePart (A5)", () => {
  it("quita separadores de ruta, puntos dobles y caracteres de control", () => {
    expect(safeFileNamePart("../../etc/passwd")).toBe("etcpasswd");
    expect(safeFileNamePart("C:\\Users\\x\\f")).toBe("CUsersxf");
    expect(safeFileNamePart("Río Bogotá\n\t#1")).toBe("Rio-Bogota-1");
    expect(safeFileNamePart("a".repeat(200))).toHaveLength(60);
  });
  it("devuelve un valor por defecto si no queda nada", () => {
    expect(safeFileNamePart("///")).toBe("muestra");
    expect(safeFileNamePart("")).toBe("muestra");
  });
});
