import { safeJsonLd } from "@/lib/security/safe-json-ld";
import type { Metadata } from "next";
import Link from "next/link";
import { IA_TOOLS } from "@/lib/ia-tools";
import { getPublishedArticleCount } from "@/lib/articles-for-indexing";

export const metadata: Metadata = {
  title: "Nosotros — Aquatech IA",
  description:
    "Misión, visión y valores del Portal IA de AquatechIA: herramientas públicas para entender y aplicar la inteligencia artificial, con fuentes citadas.",
};

// El contador de artículos viene de la base de datos: se regenera cada hora.
export const revalidate = 3600;

export default async function NosotrosPage() {
  // null si la base de datos no responde: entonces la tarjeta no se pinta (nunca una cifra parcial).
  const articleCount = await getPublishedArticleCount("ia");
  const aboutSchema = {
    "@context": "https://schema.org",
    "@type": "AboutPage",
    name: "Sobre Aquatech IA - Inteligencia Artificial",
    url: "https://aquatechia.com/ia/nosotros",
    description: "Conoce la misión, visión y valores de Aquatech IA.",
    publisher: {
      "@type": "Organization",
      name: "AquatechIA"
    }
  };

  return (
    <div className="bg-[#000000] text-[#FFFFFF]">
      <script
        type="application/ld+json"
        dangerouslySetInnerHTML={{ __html: safeJsonLd(aboutSchema) }}
      />
      {/* HERO */}
      <section className="relative overflow-hidden bg-[#000000] py-20 sm:py-28 lg:py-32">
        <div className="pointer-events-none absolute inset-0 bg-gradient-to-br from-[#000000] via-transparent to-[#000000] opacity-60" />
        <div
          aria-hidden
          className="absolute inset-0 opacity-20"
          style={{
            backgroundImage:
              'url("data:image/svg+xml,%3Csvg%20width%3D%2760%27%20height%3D%2760%27%20viewBox%3D%270%200%2060%2060%27%20xmlns%3D%27http%3A%2F%2Fwww.w3.org%2F2000%2Fsvg%27%3E%3Cg%20fill%3D%27none%27%20fill-rule%3D%27evenodd%27%3E%3Cg%20fill%3D%27%239C92AC%27%20fill-opacity%3D%270.04%27%3E%3Cpath%20d%3D%27M36%2034v-4h-2v4h-4v2h4v4h2v-4h4v-2h-4zm0-30V0h-2v4h-4v2h4v4h2V6h4V4h-4zM6%2034v-4H4v4H0v2h4v4h2v-4h4v-2H6zM6%204V0H4v4H0v2h4v4h2V6h4V4H6z%27%2F%3E%3C%2Fg%3E%3C%2Fg%3E%3C%2Fsvg%3E")',
          }}
        />
        <div className="mx-auto grid max-w-screen-xl items-center gap-12 px-4 sm:px-6 lg:grid-cols-2 lg:gap-16 lg:px-8">
          <div className="text-center lg:text-left">
            {/* Logo */}
            <div className="mb-8 flex justify-center lg:justify-start">
              <img
                src="/images/logo-aquatech.png"
                alt="Aquatech IA"
                className="h-20 w-auto object-contain"
              />
            </div>
            <h1
              className="text-4xl font-bold tracking-tight md:text-5xl lg:text-6xl"
              style={{ fontFamily: "var(--font-space), 'Space Grotesk', sans-serif" }}
            >
              Sobre Aquatech IA
            </h1>
            <p className="mx-auto mt-4 max-w-lg text-lg text-[#CCCCCC] lg:mx-0">
              Herramientas interactivas, guías y artículos para entender y
              aplicar la inteligencia artificial.
            </p>
            <div className="mt-8 flex flex-wrap justify-center gap-4 lg:justify-start">
              <Link
                href="/ia/herramientas"
                className="inline-block rounded-lg bg-[#00EFFF] px-6 py-3 text-base font-bold text-[#10111A] transition-transform duration-200 hover:scale-105"
              >
                Explorar herramientas
              </Link>
              <Link
                href="/ia/blog"
                className="inline-block rounded-lg border border-white/20 bg-[#10111A] px-6 py-3 text-base font-bold transition-all duration-200 hover:scale-105 hover:border-[#00EFFF] hover:text-[#00EFFF]"
              >
                Conocer el blog
              </Link>
            </div>
          </div>

          <div className="relative">
            <div className="absolute -inset-2 rounded-lg bg-gradient-to-r from-[#00EFFF] to-blue-500 blur transition duration-1000 opacity-30 hover:opacity-40" />
            <div className="relative overflow-hidden rounded-lg shadow-2xl">
              <img
                src="/images/portal-ia/ia-nosotros-hero.webp"
                alt="Ilustración de tecnología e inteligencia artificial"
                className="w-full h-auto transition-transform duration-300 hover:scale-105"
              />
            </div>
          </div>
        </div>
      </section>

      {/* MISIÓN & VISIÓN */}
      <section className="bg-[#000000] py-20 sm:py-24">
        <div className="mx-auto grid max-w-screen-xl grid-cols-1 gap-8 px-4 sm:px-6 md:grid-cols-2 lg:px-8">
          {/* Misión */}
          <article className="flex flex-col items-start rounded-lg border border-white/10 bg-[#10111A] p-8 transition-all hover:-translate-y-1 hover:shadow-[0_0_15px_0_rgba(0,239,255,0.3)]">
            <div className="mb-4 rounded-full bg-[#00EFFF]/10 p-3">
              <svg
                className="text-[#00EFFF]"
                width="28"
                height="28"
                viewBox="0 0 24 24"
                stroke="currentColor"
                fill="none"
                strokeWidth="2"
                strokeLinecap="round"
                strokeLinejoin="round"
                aria-hidden
              >
                <path d="M12 22s8-4 8-10V5l-8-3-8 3v7c0 6 8 10 8 10z" />
              </svg>
            </div>
            <h2
              className="text-2xl font-bold"
              style={{ fontFamily: "var(--font-space), 'Space Grotesk', sans-serif" }}
            >
              Misión
            </h2>
            <p className="mt-3 text-lg text-[#CCCCCC]">
              Ayudar a entender y aplicar la inteligencia artificial con
              herramientas abiertas, explicaciones claras y fuentes citadas,
              para estudiantes, docentes y equipos que evalúan qué puede hacer
              un modelo.
            </p>
            <ul className="mt-4 list-disc space-y-2 pl-5 text-[#CCCCCC]">
              <li>
                <span className="font-medium text-[#F3F6FF]">
                  Democratizar la comprensión de la IA:
                </span>{" "}
                herramientas públicas, documentación clara y ejemplos
                reproducibles.
              </li>
              <li>
                <span className="font-medium text-[#F3F6FF]">
                  Rigor científico continuo:
                </span>{" "}
                fuentes citadas, trazabilidad de datos y evaluación de
                sesgos.
              </li>
              <li>
                <span className="font-medium text-[#F3F6FF]">
                  Método a la vista:
                </span>{" "}
                cada herramienta y cada cifra explican de dónde salen y qué no
                cubren.
              </li>
              <li>
                <span className="font-medium text-[#F3F6FF]">
                  Comunidad y formación:
                </span>{" "}
                guías y repositorios para acelerar adopción real.
              </li>
            </ul>
            <Link
              href="#cta-final"
              className="mt-6 text-sm font-bold text-[#00EFFF] hover:underline"
            >
              Ver casos de uso →
            </Link>
          </article>

          {/* Visión */}
          <article className="flex flex-col items-start rounded-lg border border-white/10 bg-[#10111A] p-8 transition-all hover:-translate-y-1 hover:shadow-[0_0_15px_0_rgba(0,239,255,0.3)]">
            <div className="mb-4 rounded-full bg-[#00EFFF]/10 p-3">
              <svg
                className="text-[#00EFFF]"
                width="28"
                height="28"
                viewBox="0 0 24 24"
                stroke="currentColor"
                fill="none"
                strokeWidth="2"
                strokeLinecap="round"
                strokeLinejoin="round"
                aria-hidden
              >
                <circle cx="12" cy="12" r="3" />
                <path d="M12 1v6m0 6v6" />
                <path d="m21 12-6-3-6 3-6-3" />
              </svg>
            </div>
            <h2
              className="text-2xl font-bold"
              style={{ fontFamily: "var(--font-space), 'Space Grotesk', sans-serif" }}
            >
              Visión
            </h2>
            <p className="mt-3 text-lg text-[#CCCCCC]">
              Ser un recurso confiable en español para entender y evaluar la
              inteligencia artificial: explicaciones rigurosas, herramientas que
              se pueden probar y fuentes que se pueden verificar.
            </p>
            <ul className="mt-4 list-disc space-y-2 pl-5 text-[#CCCCCC]">
              <li>
                <span className="font-medium text-[#F3F6FF]">
                  IA ética por defecto:
                </span>{" "}
                filtros responsables, revisión humana y privacidad priorizada.
              </li>
              <li>
                <span className="font-medium text-[#F3F6FF]">
                  Plataforma modular:
                </span>{" "}
                microservicios Docker vercel-friendly y APIs interoperables.
              </li>
              <li>
                <span className="font-medium text-[#F3F6FF]">
                  Colaboración multi-actor:
                </span>{" "}
                academia, sector público y organizaciones locales.
              </li>
              <li>
                <span className="font-medium text-[#F3F6FF]">
                  Sostenibilidad digital:
                </span>{" "}
                optimización de cómputo y huella reducida en inferencia.
              </li>
            </ul>
            <Link
              href="#valores"
              className="mt-6 text-sm font-bold text-[#00EFFF] hover:underline"
            >
              Conoce nuestros valores →
            </Link>
          </article>
        </div>
      </section>

      {/* VALORES */}
      <section id="valores" className="scroll-mt-20 bg-[#000000] py-20 sm:py-24">
        <div className="mx-auto max-w-screen-xl px-4 text-center sm:px-6 lg:px-8">
          <h2
            className="text-3xl font-bold sm:text-4xl"
            style={{ fontFamily: "var(--font-space), 'Space Grotesk', sans-serif" }}
          >
            Nuestros Valores
          </h2>
          <p className="mx-auto mt-3 max-w-2xl text-lg text-[#CCCCCC]">
            Principios que guían cada línea de código y cada decisión
            estratégica.
          </p>

          <div className="mt-16 grid grid-cols-1 gap-8 sm:grid-cols-2 lg:grid-cols-3">
            {[
              ["Transparencia", "Modelos, supuestos y fuentes trazables."],
              [
                "Rigor científico",
                "Fuentes citadas, método publicado y reproducibilidad.",
              ],
              ["Impacto", "Método claro y cifras con fuente."],
              ["Ética de IA", "Filtros responsables y revisión humana."],
              ["Colaboración", "Trabajo en red y co-creación abierta."],
              ["Sostenibilidad", "Soluciones duraderas y eficientes."],
            ].map(([title, copy]) => (
              <div
                key={title}
                className="rounded-lg border border-white/10 bg-[#10111A] p-6 text-center transition-all hover:-translate-y-1 hover:shadow-[0_0_15px_0_rgba(0,239,255,0.2)]"
              >
                <h3 className="text-xl font-bold">{title}</h3>
                <p className="mt-2 text-sm text-[#CCCCCC]">{copy}</p>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* IMPACTO EN NÚMEROS */}
      <section className="bg-[#10111A] py-16">
        <div className="mx-auto max-w-screen-xl px-4 sm:px-6 lg:px-8">
          <div className="text-center mb-12">
            <h2
              className="text-3xl font-bold"
              style={{ fontFamily: "var(--font-space), 'Space Grotesk', sans-serif" }}
            >
              El proyecto en cifras
            </h2>
            <p className="mt-3 text-lg text-[#B6C2DF]">
              Cifras que el propio sitio calcula.
            </p>
          </div>
          {/* Solo cifras que el sitio deriva de su propio código: no se escriben a mano. */}
          <div className="mx-auto grid max-w-2xl grid-cols-1 sm:grid-cols-2 gap-6">
            {[
              [String(IA_TOOLS.filter((t) => t.status === "available").length), "Herramientas de IA públicas"],
              ...(articleCount === null ? [] : [[String(articleCount), "Artículos técnicos publicados"]]),
            ].map(([kpi, label]) => (
              <div
                key={label}
                className="rounded-lg border border-white/10 bg-[#10111A] p-6 text-center transition-all hover:-translate-y-1 hover:shadow-[0_0_15px_0_rgba(0,239,255,0.2)]"
              >
                <div className="text-3xl font-bold text-[#00EFFF]">{kpi}</div>
                <p className="mt-2 text-sm text-[#B6C2DF]">{label}</p>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* FAQ */}
      <section className="bg-[#000000] py-20 sm:py-24">
        <div className="mx-auto max-w-screen-xl px-4 sm:px-6 lg:px-8">
          <div className="text-center">
            <h2
              className="text-3xl font-bold sm:text-4xl"
              style={{ fontFamily: "var(--font-space), 'Space Grotesk', sans-serif" }}
            >
              Preguntas Frecuentes
            </h2>
            <p className="mt-3 text-lg text-[#CCCCCC]">
              Respuestas claras a tus dudas más comunes.
            </p>
          </div>

          <div className="mx-auto mt-12 max-w-3xl space-y-4">
            {faqItems.map(({ q, a }) => (
              <details
                key={q}
                className="group overflow-hidden rounded-lg border border-white/10 bg-[#10111A]"
              >
                <summary className="flex cursor-pointer list-none items-center justify-between p-5 hover:bg-white/5">
                  <span className="font-medium">{q}</span>
                  <svg
                    className="h-5 w-5 text-[#00EFFF] transition-transform duration-300 group-open:rotate-180"
                    viewBox="0 0 20 20"
                    fill="currentColor"
                    aria-hidden
                  >
                    <path
                      fillRule="evenodd"
                      d="M5.293 7.293a1 1 0 011.414 0L10 10.586l3.293-3.293a1 1 0 111.414 1.414l-4 4a1 1 0 01-1.414 0l-4-4a1 1 0 010-1.414z"
                      clipRule="evenodd"
                    />
                  </svg>
                </summary>
                <div className="px-5 pb-5 text-[#CCCCCC]">{a}</div>
              </details>
            ))}
          </div>
        </div>
      </section>

      {/* CTA FINAL */}
      <section id="cta-final" className="scroll-mt-20 bg-gradient-to-tr from-[#00EFFF]/20 to-[#000000] py-20 sm:py-24">
        <div className="mx-auto max-w-screen-xl px-4 text-center sm:px-6 lg:px-8">
          <h2
            className="mx-auto max-w-3xl text-3xl font-bold md:text-4xl"
            style={{ fontFamily: "var(--font-space), 'Space Grotesk', sans-serif" }}
          >
            ¿Listo para entender cómo funciona la IA?
          </h2>
          <p className="mx-auto mt-4 max-w-xl text-lg text-[#CCCCCC]">
            Sumérgete en nuestras herramientas, explora el blog o colabora con
            nosotros.
          </p>
          <div className="mt-8 flex flex-wrap justify-center gap-4">
            <Link
              href="/ia/herramientas"
              className="inline-block rounded-lg bg-[#00EFFF] px-8 py-4 text-lg font-bold text-[#10111A] shadow-[0_0_20px_rgba(0,239,255,0.4)] transition-transform duration-200 hover:scale-105"
            >
              Comenzar ahora
            </Link>
            <Link
              href="/ia/blog"
              className="inline-block rounded-lg border border-white/20 bg-[#10111A] px-8 py-4 text-lg font-bold transition-all duration-200 hover:scale-105 hover:border-[#00EFFF] hover:text-[#00EFFF]"
            >
              Ver el blog
            </Link>
          </div>
        </div>
      </section>
    </div>
  );
}

const faqItems = [
  {
    q: "¿De qué trata el Portal IA?",
    a: "Es un conjunto de herramientas interactivas, guías y artículos para entender cómo funcionan los modelos de lenguaje y la IA generativa, y aplicarlos con criterio. Las herramientas ambientales están en el Portal Ambiental, que es independiente.",
  },
  {
    q: "¿Las herramientas son públicas?",
    a: "Sí, la mayoría son de acceso público para fomentar la colaboración. Algunas funciones avanzadas requieren autenticación gratuita para guardar proyectos o preferencias.",
  },
  {
    q: "¿Qué es un LLM?",
    a: "Un LLM (Large Language Model) es un modelo entrenado para entender y generar lenguaje. Lo usamos para resumir informes, responder preguntas y asistir en tareas técnicas de forma controlada.",
  },
  {
    q: "¿Dónde corre la infraestructura?",
    a: "El frontend corre en Vercel. Los microservicios (Docker) se despliegan en proveedores vercel-friendly o nubes dedicadas para optimizar costo y latencia, con monitoreo y logs centralizados.",
  },
  {
    q: "¿Puedo proponer datasets?",
    a: "¡Claro! Buscamos datos de calidad para mejorar modelos y evaluar sesgos. Si tienes uno, contáctanos a través de nuestros canales oficiales.",
  },
];
