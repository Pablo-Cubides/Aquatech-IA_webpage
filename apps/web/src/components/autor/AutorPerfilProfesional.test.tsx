/**
 * Bloque «Cómo puedo ayudar» de /ia/autor y /ambiental/autor (DIS-007): estructura de encabezados,
 * enlaces y tema por portal. No fija los textos (son provisionales, los reemplaza Redacción).
 */
import React from "react";
import { renderToStaticMarkup } from "react-dom/server";
import { describe, expect, it } from "vitest";
import { AutorPerfilProfesional } from "./AutorPerfilProfesional";
import { CONTACTO_MAILTO, LINKEDIN_AUTOR } from "@/lib/site-config";

const base = {
  titulo: "Titulo principal",
  tituloProblemas: "Problemas",
  problemas: [
    { titulo: "P1", detalle: "d1" },
    { titulo: "P2", detalle: "d2" },
    { titulo: "P3", detalle: "d3" },
  ],
  tituloMuestras: "Muestras",
  muestras: [
    { titulo: "M1", detalle: "m1", href: "/uno" },
    { titulo: "M2", detalle: "m2", href: "#proyectos" },
  ],
  contacto: { etiqueta: "Contactar", href: CONTACTO_MAILTO },
  enlaces: [
    { etiqueta: "LinkedIn", href: LINKEDIN_AUTOR, externo: true },
    { etiqueta: "Descargar CV", href: "/cv/x.pdf", descarga: true },
  ],
  nota: "Una nota",
};

const html = (portal: "ia" | "ambiental") =>
  renderToStaticMarkup(<AutorPerfilProfesional portal={portal} {...base} />);

describe("AutorPerfilProfesional", () => {
  it.each(["ia", "ambiental"] as const)("%s: h2 y dos h3, sin h1, sección con nombre", (portal) => {
    const out = html(portal);
    expect(out).not.toMatch(/<h1/);
    expect((out.match(/<h2/g) ?? []).length).toBe(1);
    expect((out.match(/<h3/g) ?? []).length).toBe(2);
    expect(out.indexOf("<h2")).toBeLessThan(out.indexOf("<h3"));
    expect(out).toContain('aria-labelledby="perfil-profesional-titulo"');
    expect(out).toContain('id="perfil-profesional-titulo"');
  });

  it("el botón de contacto usa el enlace recibido (una sola fuente: site-config)", () => {
    const out = html("ia");
    expect(out).toContain(`href="${CONTACTO_MAILTO}"`);
    expect(CONTACTO_MAILTO).toMatch(/^mailto:[^@\s]+@[^@\s]+$/);
  });

  it("LinkedIn abre aparte con rel seguro y el CV se descarga", () => {
    const out = html("ambiental");
    const linkedin = out.match(/<a[^>]*href="https:\/\/www\.linkedin\.com[^>]*>/)?.[0] ?? "";
    expect(linkedin).toContain('target="_blank"');
    expect(linkedin).toContain('rel="noopener noreferrer"');
    const cv = out.match(/<a[^>]*href="\/cv\/x\.pdf"[^>]*>/)?.[0] ?? "";
    expect(cv).toContain("download");
  });

  it("las muestras son enlaces y se renderizan todas", () => {
    const out = html("ia");
    expect(out).toContain('href="/uno"');
    expect(out).toContain('href="#proyectos"');
  });

  it("cada portal usa su propio tema (sin mezclar colores)", () => {
    expect(html("ia")).toContain("bg-[#10111A]");
    expect(html("ia")).not.toContain("bg-gray-50");
    expect(html("ambiental")).toContain("bg-gray-50");
    expect(html("ambiental")).not.toContain("bg-[#10111A]");
  });
});
