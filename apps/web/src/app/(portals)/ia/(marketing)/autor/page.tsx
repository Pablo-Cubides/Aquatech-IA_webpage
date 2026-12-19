import { safeJsonLd } from "@/lib/security/safe-json-ld";
import { AutorPerfilProfesional } from "@/components/autor/AutorPerfilProfesional";
import { CONTACTO_EMAIL, CONTACTO_MAILTO, LINKEDIN_AUTOR } from "@/lib/site-config";
import type { Metadata } from "next";
import Image from "next/image";
import Link from "next/link";
import {
  ChevronRight,
  ArrowLeft,
  ArrowRight,
  Cpu,
  Mail,
  Linkedin,
  Brain,
  Zap,
  TrendingUp,
  Code,
  Database,
  Sparkles,
  FileText,
  RotateCcw,
  Trophy,
} from "lucide-react";

// Component interfaces
interface ExpertiseCardProps {
  icon: React.ReactNode;
  title: string;
  desc: string;
}

interface ProjectCardProps {
  title: string;
  desc: string;
  image: string;
  href: string;
}

interface ProjectWideProps {
  badge: string;
  title: string;
  impact: string;
  desc: string;
  image: string;
  /** Sin href la tarjeta no es un enlace. */
  href?: string;
  tags?: string[];
  metrics?: { label: string; value: string }[];
  /** Texto bajo la tarjeta, fuera del enlace de la tarjeta (puede llevar sus propios enlaces). */
  note?: React.ReactNode;
}

interface StackCardProps {
  icon: React.ReactNode;
  title: string;
  desc: string;
}

interface ArticleCardProps {
  title: string;
  excerpt: string;
  category: string;
  readTime: string;
  href: string;
}

interface FaqProps {
  q: string;
  a: string;
}

// Component definitions
const ExpertiseCard: React.FC<ExpertiseCardProps> = ({ icon, title, desc }) => (
  <div className="bg-[var(--bg-tertiary)] border border-[var(--border-secondary)] p-6 rounded-xl">
    <div className="text-[var(--accent-primary)] mb-4">{icon}</div>
    <h3 className="text-xl font-semibold text-[var(--text-primary)] mb-3">
      {title}
    </h3>
    <p className="text-[var(--text-secondary)]">{desc}</p>
  </div>
);

const ProjectCard: React.FC<ProjectCardProps> = ({
  title,
  desc,
  image,
  href,
}) => (
  <Link
    href={href}
    className="group block bg-[var(--bg-tertiary)] border border-[var(--border-secondary)] rounded-xl overflow-hidden hover:border-[var(--accent-primary)] transition-colors"
  >
    <div className="aspect-video relative overflow-hidden bg-gradient-to-br from-[var(--accent-primary)] to-[var(--accent-secondary)]">
      <img
        src={image}
        alt={title}
        className="w-full h-full object-cover transition-transform duration-500 group-hover:scale-110"
      />
      <div className="absolute inset-0 bg-black/20 group-hover:bg-transparent transition-colors" />
    </div>
    <div className="p-6">
      <h3 className="text-xl font-semibold text-[var(--text-primary)] mb-3 group-hover:text-[var(--accent-primary)] transition-colors">
        {title}
      </h3>
      <p className="text-[var(--text-secondary)]">{desc}</p>
    </div>
  </Link>
);

const ProjectWide: React.FC<ProjectWideProps> = ({
  badge,
  title,
  impact,
  desc,
  image,
  href,
  tags,
  metrics,
  note,
}) => {
  const Wrapper: React.ElementType = href ? Link : "div";
  return (
  <div className="lg:col-span-3">
    <Wrapper
      {...(href ? { href } : {})}
      className="group block bg-[var(--bg-tertiary)] border border-[var(--border-secondary)] rounded-2xl overflow-hidden hover:border-[var(--accent-primary)] hover:shadow-[0_0_30px_rgba(0,180,216,0.15)] transition-all duration-300 relative"
      itemScope
      itemType="https://schema.org/SoftwareApplication"
    >
      <div className="flex flex-col lg:flex-row relative z-10 bg-[#060606]">
        <div className="relative overflow-hidden aspect-video lg:aspect-auto lg:w-1/2 bg-gradient-to-br from-[var(--accent-primary)] to-[var(--accent-secondary)]">
          <img
            src={image}
            alt={title}
            itemProp="image"
            className="block object-cover w-full h-full transition-transform duration-700 group-hover:scale-105"
          />
          <div className="absolute inset-0 transition-opacity duration-300 opacity-20 bg-gradient-to-r from-black via-transparent to-transparent group-hover:opacity-0" />
        </div>
        <div className="p-8 lg:w-1/2 lg:p-10 flex flex-col justify-center">
          <div className="flex items-start justify-between mb-4">
            <span className="inline-block px-3 py-1 bg-[var(--accent-primary)]/10 text-[var(--accent-primary)] border border-[var(--accent-primary)]/20 text-xs font-bold tracking-wider rounded-full uppercase">
              {badge}
            </span>
          </div>

          <h3
            className="text-2xl md:text-3xl font-bold text-white mb-3 group-hover:text-[var(--accent-primary)] transition-colors leading-tight"
            itemProp="name"
          >
            {title}
          </h3>

          <p className="text-[var(--accent-secondary)] font-medium mb-4 text-sm md:text-base leading-snug">
            {impact}
          </p>

          <p
            className="text-[var(--text-secondary)] mb-6 text-sm md:text-base leading-relaxed"
            itemProp="description"
          >
            {desc}
          </p>

          {metrics && metrics.length > 0 && (
            <div className="grid grid-cols-2 gap-4 mb-6 pb-6 border-b border-[var(--border-secondary)]/50">
              {metrics.map((m) => (
                <div key={m.label} className="group/metric">
                  <div className="text-xl md:text-2xl font-black text-transparent bg-clip-text bg-gradient-to-r from-white to-[var(--text-secondary)] group-hover/metric:text-[var(--accent-primary)] transition-colors duration-300">
                    {m.value}
                  </div>
                  <div className="mt-1 text-xs font-semibold tracking-widest uppercase text-[var(--accent-tertiary)]">
                    {m.label}
                  </div>
                </div>
              ))}
            </div>
          )}

          <div className="flex-grow" />

          <div className="flex flex-col gap-6 sm:flex-row sm:items-end w-full">
            {tags && tags.length > 0 && (
              <div className="flex flex-wrap gap-2 flex-grow">
                {tags.map((tag) => (
                  <span
                    key={tag}
                    className="px-2.5 py-1 text-xs font-semibold bg-[var(--bg-secondary)] text-[var(--text-secondary)] border border-[var(--border-secondary)] rounded-md"
                  >
                    {tag}
                  </span>
                ))}
              </div>
            )}

            {href && (
              <div className="flex items-center text-[var(--accent-primary)] font-bold text-sm tracking-wide uppercase mt-4 sm:mt-0 transition-transform group-hover:translate-x-2">
                Explorar Arquitectura <ArrowRight className="w-5 h-5 ml-2" />
              </div>
            )}
          </div>
        </div>
      </div>

      {/* Decorative Glow Elements */}
      <div className="absolute top-0 right-0 -mr-20 -mt-20 w-64 h-64 bg-[var(--accent-primary)]/10 rounded-full blur-[100px] pointer-events-none group-hover:bg-[var(--accent-primary)]/20 transition-colors duration-700" />
      <div className="absolute bottom-0 left-0 -ml-20 -mb-20 w-64 h-64 bg-[var(--accent-secondary)]/10 rounded-full blur-[100px] pointer-events-none group-hover:bg-[var(--accent-secondary)]/20 transition-colors duration-700" />
    </Wrapper>
    {note && (
      <p className="mt-4 text-sm leading-relaxed text-[var(--text-secondary)]">{note}</p>
    )}
  </div>
  );
};

const StackCard: React.FC<StackCardProps> = ({ icon, title, desc }) => (
  <div className="bg-[var(--bg-tertiary)] border border-[var(--border-secondary)] p-6 rounded-xl">
    <div className="text-[var(--accent-primary)] mb-4">{icon}</div>
    <h3 className="text-xl font-semibold text-[var(--text-primary)] mb-3">
      {title}
    </h3>
    <p className="text-[var(--text-secondary)]">{desc}</p>
  </div>
);

const ArticleCard: React.FC<ArticleCardProps> = ({
  title,
  excerpt,
  category,
  readTime,
  href,
}) => (
  <Link
    href={href}
    className="group block bg-[var(--bg-tertiary)] border border-[var(--border-secondary)] p-6 rounded-xl hover:border-[var(--accent-primary)] transition-colors"
  >
    <span className="inline-block px-3 py-1 bg-[var(--accent-primary)] text-white text-sm font-medium rounded-full mb-4">
      {category}
    </span>
    <h3 className="text-xl font-semibold text-[var(--text-primary)] mb-3 group-hover:text-[var(--accent-primary)] transition-colors">
      {title}
    </h3>
    <p className="text-[var(--text-secondary)] mb-4">{excerpt}</p>
    <span className="text-sm text-[var(--text-tertiary)]">{readTime}</span>
  </Link>
);

const Faq: React.FC<FaqProps> = ({ q, a }) => (
  <details className="p-6 group">
    <summary className="flex items-center justify-between list-none cursor-pointer">
      <h3 className="text-lg font-semibold text-[var(--text-primary)] group-open:text-[var(--accent-primary)] transition-colors">
        {q}
      </h3>
      <ChevronRight className="w-5 h-5 text-[var(--text-secondary)] group-open:rotate-90 transition-transform" />
    </summary>
    <div className="mt-4 text-[var(--text-secondary)]">
      <p>{a}</p>
    </div>
  </details>
);

export const metadata: Metadata = {
  title:
    "Pablo Cubides: autor en IA y redes neuronales | AquatechIA",
  description:
    "Pablo Cubides, autor en IA de AquatechIA: desarrollo full-stack, LLM, RAG, agentes y modelos generativos. Dirección técnica y docencia en LATAM.",
  alternates: { canonical: "/ia/autor" },
  openGraph: {
    title:
      "Pablo A. Cubides — IA, redes neuronales, optimización y desarrollo full-stack",
    description:
      "LLMs, RAG, agentes, modelos generativos, visión por computador; FastAPI, Next.js, Tailwind v4, Prisma/PostgreSQL, Vercel en AquatechIA.",
    type: "profile",
    url: "/ia/autor",
    images: [
      {
        url: "/images/portal-ia/autor/pablo-cubides.png",
        width: 1200,
        height: 1600,
        alt: "Retrato de Pablo A. Cubides - IA Specialist",
      },
    ],
  },
  twitter: {
    card: "summary_large_image",
    title: "Pablo Cubides — IA, redes neuronales y desarrollo full-stack",
    description:
      "Prototipos con LLMs y agentes, FastAPI + Next.js, DevOps ligero en Vercel, analítica y optimización.",
  },
};

export default function IAAutorPage() {
  const personJsonLd = {
    "@context": "https://schema.org",
    "@type": "Person",
    name: "Pablo Cubides",
    jobTitle:
      "Desarrollador en IA, redes neuronales y optimización · Docente universitario",
    email: CONTACTO_EMAIL,
    sameAs: ["https://www.linkedin.com/in/pacubidesg/"],
    worksFor: {
      "@type": "Organization",
      name: "AquatechIA",
      url: "https://aquatechia.com",
    },
    knowsAbout: [
      "Large Language Models",
      "RAG",
      "Agentes de IA",
      "Modelos generativos",
      "Visión por computador",
      "FastAPI",
      "Next.js",
      "Tailwind CSS v4",
      "Prisma",
      "PostgreSQL",
      "Vercel",
      "Sentry",
      "OpenTelemetry",
      "Redis",
      "WebSockets",
      "Redes neuronales",
      "Optimización",
    ],
  };

  const faqJsonLd = {
    "@context": "https://schema.org",
    "@type": "FAQPage",
    mainEntity: [
      {
        "@type": "Question",
        name: "¿Qué construyes con LLMs y agentes?",
        acceptedAnswer: {
          "@type": "Answer",
          text: "Asistentes y automatizaciones con RAG, agentes y orquestadores (LangChain, CrewAI, n8n), integrados a backends FastAPI y frontends Next.js.",
        },
      },
      {
        "@type": "Question",
        name: "¿Cómo abordas un MVP de IA?",
        acceptedAnswer: {
          "@type": "Answer",
          text: "Definición clara del caso de uso, diseño de arquitectura (pipelines, datos y observabilidad), prototipo funcional con APIs y UI, y despliegue en Vercel.",
        },
      },
      {
        "@type": "Question",
        name: "¿Cuál es tu stack preferido?",
        acceptedAnswer: {
          "@type": "Answer",
          text: "Python 3.13.3 + FastAPI, Next.js 15 + Tailwind v4, Prisma + PostgreSQL (Neon/Supabase), Sentry + OpenTelemetry, Firebase Auth, MercadoPago y Brevo.",
        },
      },
    ],
  };

  return (
    <>
      {/* JSON-LD SEO */}
      {/* JSON-LD SEO */}
      <script
        type="application/ld+json"
        dangerouslySetInnerHTML={{ __html: safeJsonLd(personJsonLd) }}
      />
      <script
        type="application/ld+json"
        dangerouslySetInnerHTML={{ __html: safeJsonLd(faqJsonLd) }}
      />

      <div className="body-font bg-[#000000] text-[#CCCCCC]">
        {/* Header con breadcrumb */}
        <header className="bg-[#000000]/80 backdrop-blur border-b border-[rgba(0,239,255,0.1)] sticky top-0 z-40">
          <div className="px-4 mx-auto max-w-7xl sm:px-6 lg:px-8">
            <div className="flex items-center justify-between h-16">
              <nav aria-label="Breadcrumb" className="text-sm">
                <ol className="flex items-center space-x-2">
                  <li>
                    <Link
                      href="/ia"
                      className="text-[#CCCCCC] hover:text-[#00efff] transition-colors"
                    >
                      Portal IA
                    </Link>
                  </li>
                  <li>
                    <ChevronRight className="text-[#CCCCCC]" />
                  </li>
                  <li>
                    <Link
                      href="/ia/blog"
                      className="text-[#CCCCCC] hover:text-[#00efff] transition-colors"
                    >
                      Blog
                    </Link>
                  </li>
                  <li>
                    <ChevronRight className="text-[#CCCCCC]" />
                  </li>
                  <li className="font-medium text-[#00efff]">Pablo Cubides</li>
                </ol>
              </nav>

              <Link
                href="/ia/blog"
                className="inline-flex items-center gap-2 px-4 py-2 text-sm font-medium text-[#00efff] hover:bg-white/5 rounded-lg transition-colors"
              >
                <ArrowLeft className="w-4 h-4" />
                Volver al Blog
              </Link>
            </div>
          </div>
        </header>

        {/* HERO Section */}
        <section className="gradient-bg py-8 md:py-12 border-b border-[rgba(0,239,255,0.1)] relative overflow-hidden">
          <div className="absolute inset-0 pointer-events-none opacity-20">
            <div className="absolute top-1/4 left-1/4 w-64 h-64 bg-[#00efff] rounded-full blur-3xl opacity-20"></div>
            <div className="absolute bottom-1/4 right-1/4 w-64 h-64 bg-[#0095FF] rounded-full blur-3xl opacity-20"></div>
          </div>

          <div className="relative grid items-center grid-cols-1 gap-10 px-4 mx-auto max-w-7xl sm:px-6 lg:px-8 lg:grid-cols-12">
            <div className="lg:col-span-7">
              {/* Logo Aquatech */}
              <div className="mb-4">
                <img
                  src="/images/logo-aquatech.png"
                  alt="Aquatech IA"
                  className="object-contain w-auto h-16"
                />
              </div>

              <div className="mb-4">
                <span className="inline-flex items-center px-3 py-1 text-sm font-medium text-white rounded-full tech-gradient">
                  <Cpu className="w-4 h-4 mr-1" />
                  IA Specialist
                </span>
              </div>

              <h1 className="text-4xl font-bold leading-tight text-white title-font md:text-5xl lg:text-6xl">
                Pablo Cubides
              </h1>
              <p className="mt-3 text-lg font-medium text-white md:text-xl">
                Ingeniero Químico · M. Sc. en Ingeniería Ambiental · Docente
                universitario · Desarrollador en IA, redes neuronales y
                optimización
              </p>

              <p className="mt-4 text-[#CCCCCC] max-w-2xl leading-relaxed">
                IA aplicada a optimización, modelación de procesos con redes
                neuronales, análisis de datos y desarrollo de software. Integro
                LLMs y agentes, modelos generativos y visión por computador con
                plataformas full-stack para construir productos y prototipos
                funcionales.
              </p>

              <div className="flex flex-col gap-3 mt-6 sm:flex-row">
                <a
                  href={CONTACTO_MAILTO}
                  className="inline-flex items-center justify-center px-6 py-3 font-semibold text-[#000000] transition-colors rounded-lg bg-[#00efff] hover:bg-[#66f5ff]"
                >
                  <Mail className="w-5 h-5 mr-2" />
                  Contactar
                </a>
                <a
                  href={LINKEDIN_AUTOR}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="inline-flex items-center justify-center rounded-lg border border-[#00efff] text-[#00efff] px-6 py-3 font-semibold hover:bg-white/5 transition-colors"
                >
                  <Linkedin className="w-5 h-5 mr-2" />
                  LinkedIn
                </a>
                <a
                  href="/cv/pablo-cubides-ia.pdf"
                  download
                  className="inline-flex items-center justify-center rounded-lg border border-[rgba(0,239,255,0.1)] px-6 py-3 font-semibold hover:bg-white/5 transition-colors text-white"
                >
                  <FileText className="w-5 h-5 mr-2" />
                  Descargar CV
                </a>
                <Link
                  href="#articulos"
                  className="inline-flex items-center justify-center rounded-lg border border-[rgba(0,239,255,0.1)] px-6 py-3 font-semibold hover:bg-white/5 transition-colors text-white"
                >
                  <Brain className="w-5 h-5 mr-2" />
                  Ver Artículos IA
                </Link>
              </div>
            </div>

            <div className="flex justify-center lg:col-span-5 lg:justify-end">
              <div className="relative">
                <div className="absolute -inset-4 bg-gradient-to-tr from-[#00efff] to-[#0095FF] rounded-2xl blur-2xl opacity-20"></div>
                <div className="relative aspect-[3/4] w-52 sm:w-64 lg:w-80 overflow-hidden rounded-2xl border border-gray-800 shadow-2xl">
                  <Image
                    src="/images/portal-ia/autor/pablo-cubides.png"
                    alt="Retrato de Pablo Andrés Cubides Guerrero - IA Specialist"
                    fill
                    className="object-cover"
                    priority
                  />
                </div>
              </div>
            </div>
          </div>
        </section>

        {/* PERFIL PROFESIONAL (RED-012, AUD-006): para quien llegó con «qué es un modelo de lenguaje» o jugó con el simulador.
            Servicios confirmados por Andrés el 19-dic: capacitación de equipos, asesorías y soluciones a medida. Sin cursos, precios ni promesas. */}
        <AutorPerfilProfesional
          portal="ia"
          titulo="Cómo puedo ayudar"
          tituloProblemas="Si llegaste con una de estas preguntas"
          problemas={[
            {
              titulo: "Qué es un modelo de lenguaje y cómo funciona",
              detalle: "Un simulador de siete etapas, de texto a texto, y una guía que lo explica.",
            },
            {
              titulo: "Cómo cambian las respuestas con la temperatura, el top-k y el top-p",
              detalle: "Un simulador de decodificación con controles para probarlo tú.",
            },
            {
              titulo: "Pasar de un caso de uso a un prototipo con IA",
              detalle: "Mi experiencia con APIs en FastAPI, interfaces en Next.js, RAG y agentes, y una guía de implementación de IA en empresas.",
            },
            {
              titulo: "Automatizar flujos con agentes de IA",
              detalle: "Cubides_bots, mi proyecto, es un ejemplo: agentes con memoria propia que corren en un equipo local.",
            },
          ]}
          tituloMuestras="Trabajo que puedes abrir"
          muestras={[
            {
              titulo: "Cómo funcionan los LLM: simulador",
              detalle: "Siete etapas interactivas, de la entrada de texto a la respuesta.",
              href: "/ia/herramientas/como-funcionan-llm",
            },
            {
              titulo: "Qué es un modelo de lenguaje (LLM) y cómo funciona: guía",
              detalle: "La guía que acompaña al simulador.",
              href: "/ia/blog/que-es-un-modelo-de-lenguaje",
            },
            {
              titulo: "Cubides_bots: sistema multi-agente local",
              detalle:
                "Tres agentes (docencia, desarrollo personal y negocio), cada uno con su memoria y sus secretos, en contenedores Docker con privilegios reducidos.",
              href: "#proyectos",
            },
          ]}
          contacto={{ etiqueta: "Contactar", href: CONTACTO_MAILTO }}
          enlaces={[
            { etiqueta: "LinkedIn", href: LINKEDIN_AUTOR, externo: true },
            { etiqueta: "Descargar CV", href: "/cv/pablo-cubides-ia.pdf", descarga: true },
          ]}
          nota="Ofrezco asesorías, capacitación de equipos en IA y soluciones a medida. Si tienes un caso concreto, escríbeme y vemos si puedo ayudarte."
        />

        {/* SOBRE EL AUTOR */}
        <section className="py-16 md:py-24 bg-[#000000]">
          <div className="grid items-center gap-10 px-4 mx-auto max-w-7xl sm:px-6 lg:px-8 lg:grid-cols-12">
            <div className="lg:col-span-7">
              <h2 className="mb-6 text-3xl text-white title-font md:text-4xl">
                Resumen ejecutivo
              </h2>
              <div className="space-y-4 text-[#CCCCCC] leading-relaxed">
                <p>
                  Profesional colombiano con enfoque en IA y redes neuronales
                  aplicado a optimización, modelación de procesos, análisis de
                  datos y desarrollo de software. Como autor en AquatechIA,
                  comparto experiencia en dirección y gestión de proyectos,
                  docencia universitaria y transferencia de conocimiento en
                  Latinoamérica.
                </p>

                <div className="bg-gradient-to-r from-[rgba(0,239,255,0.1)] to-[rgba(0,149,255,0.1)] border border-[rgba(0,239,255,0.2)] rounded-lg p-4 mt-6">
                  <h3 className="mb-3 text-lg font-semibold text-white title-font">
                    Lo que aporto a equipos y organizaciones
                  </h3>
                  <ul className="ml-5 space-y-2 text-sm list-disc">
                    <li>
                      <strong>Solución de problemas con IA:</strong> del caso de
                      uso al prototipo (APIs en FastAPI, UIs en Next.js,
                      despliegue en Vercel)
                    </li>
                    <li>
                      <strong>Optimización y analítica:</strong> estadística y
                      ML para mejorar procesos y automatizar flujos
                    </li>
                    <li>
                      <strong>Arquitectura de productos de IA:</strong>{" "}
                      pipelines (RAG, agentes, generativos), observabilidad y
                      buenas prácticas
                    </li>
                    <li>
                      <strong>Gestión y liderazgo técnico:</strong> coordinación
                      de equipos, alcance, planificación y comunicación
                    </li>
                  </ul>
                </div>
              </div>
            </div>
            <div className="lg:col-span-5">
              <div className="rounded-xl overflow-hidden border border-[rgba(0,239,255,0.1)]">
                <Image
                  src="/images/portal-ia/blog/reunion-equipo-ia.jpg"
                  alt="Pablo Cubides trabajando en arquitecturas de IA"
                  width={600}
                  height={400}
                  className="object-cover w-full h-full"
                />
              </div>
            </div>
          </div>
        </section>

        {/* COMPETENCIAS CLAVE */}
        <section className="py-16 md:py-24">
          <div className="px-4 mx-auto max-w-7xl sm:px-6 lg:px-8">
            <h2 className="mb-10 text-3xl text-center text-white title-font md:text-4xl">
              Competencias clave en IA
            </h2>

            <div className="flex flex-wrap justify-center gap-2 mb-10 md:gap-3">
              {[
                "LLMs",
                "RAG",
                "Agentes de IA",
                "Modelos generativos",
                "Visión por computador",
                "Redes neuronales",
                "FastAPI",
                "Next.js 15",
                "Tailwind v4",
                "Prisma + PostgreSQL",
                "Vercel",
                "Sentry + OpenTelemetry",
                "WebSockets",
                "Docker",
                "Redis",
              ].map((tag) => (
                <span
                  key={tag}
                  className="inline-flex items-center rounded-full bg-[#10111A] border border-[rgba(0,239,255,0.1)] px-4 py-2 text-sm font-medium text-[#CCCCCC] shadow-sm hover:border-[#00efff] hover:shadow-md transition-all"
                >
                  {tag}
                </span>
              ))}
            </div>

            <div className="grid grid-cols-1 gap-6 md:grid-cols-3">
              <ExpertiseCard
                icon={<Brain className="w-6 h-6" />}
                title="LLMs, RAG y agentes"
                desc="LM Studio, Ollama, LangChain, CrewAI y n8n. Prototipos de asistentes y automatizaciones con orquestación y memoria para casos de uso específicos."
              />
              <ExpertiseCard
                icon={<Zap className="w-6 h-6" />}
                title="Redes neuronales y generativos"
                desc="Stable Diffusion (A1111/ComfyUI), DreamBooth, FLUX, InstantID + ControlNet Hair integrados en herramientas web con FastAPI y Next.js."
              />
              <ExpertiseCard
                icon={<TrendingUp className="w-6 h-6" />}
                title="Optimización y analítica"
                desc="ANOVA, t-Student y métricas prácticas para insights y mejora continua; dashboards útiles orientados a decisiones basadas en datos."
              />
            </div>
          </div>
        </section>

        {/* PROYECTOS DE IA */}
        <section id="proyectos" className="py-16 md:py-24 bg-[#000000]">
          <div className="px-4 mx-auto max-w-7xl sm:px-6 lg:px-8">
            <h2 className="mb-12 text-3xl text-center text-white title-font md:text-4xl">
              Proyectos y desarrollos de IA
            </h2>

            <div className="grid grid-cols-1 gap-8 lg:grid-cols-3">
              <ProjectWide
                badge="SISTEMA MULTI-AGENTE (2026–)"
                title="Cubides_bots: sistema multi-agente local"
                impact="Tres agentes (docencia, desarrollo personal y negocio), cada uno con su memoria y sus secretos, en contenedores Docker con privilegios reducidos y secretos cifrados con SOPS/AGE."
                desc="Corre en un equipo local con Windows y Docker, orquestado con PowerShell y Python. Los agentes usan modelos de lenguaje en la nube de distintos proveedores."
                image="/images/portal-ia/blog/cubides-bots-hero.png"
                tags={[
                  "Python",
                  "PowerShell Core",
                  "Docker Compose",
                  "SOPS",
                  "Agentes locales",
                  "Node.js",
                ]}
                note={
                  <>
                    Uno de los agentes de este ecosistema es un{" "}
                    <Link
                      href="/ia/coach-salud"
                      className="font-semibold text-[var(--accent-primary)] hover:underline"
                    >
                      Coach de Salud personal
                    </Link>
                    : una integración privada de uso individual; no es un producto ni
                    se ofrece a terceros.
                  </>
                }
              />

              <ProjectCard
                title="Spartan Club: Marketplace Multimodal"
                desc="Infraestructura full-stack de alto rendimiento con Next.js 15, React 19 e integración de visión artificial vía Gemini 1.5 Flash."
                image="https://res.cloudinary.com/lv3hwy1f/image/upload/v1793701248/articulos/aquatech-ia/spartan-webpage-hero.jpg"
                href="/ia/blog"
              />

              <ProjectCard
                title="WhatsApp Enterprise AI Platform"
                desc="Chatbots conversacionales robustos con automatización Playwright, arquitectura de workers distribuida (Celery) y persistencia SQL."
                image="/images/portal-ia/blog/chatbot-whatsapp-hero.png"
                href="/ia/blog/guia-practica-implementacion-ia-empresas"
              />

              <ProjectCard
                title="Aquatech-IA: Portal Ambiental"
                desc="Ecosistema monorepo avanzado (Turborepo) con ingesta de macro-datos OpenAQ/GBIF y soporte para Model Context Protocol (MCP)."
                image="https://res.cloudinary.com/lv3hwy1f/image/upload/v1793701249/articulos/aquatech-ia/aquatech-ia-hero.jpg"
                href="/ambiental"
              />
            </div>
          </div>
        </section>

        {/* STACK TECNOLÓGICO */}
        <section className="py-16 md:py-24">
          <div className="px-4 mx-auto max-w-7xl sm:px-6 lg:px-8">
            <h2 className="mb-12 text-3xl text-center text-white title-font md:text-4xl">
              Stack tecnológico IA
            </h2>
            <div className="grid grid-cols-1 gap-6 md:grid-cols-3">
              <StackCard
                icon={<Code className="w-6 h-6" />}
                title="Lenguajes & Framework"
                desc="Python (3.13.3), TypeScript/JS. Backend: FastAPI con async/await; Frontend: Next.js 15 (App Router) + Tailwind CSS v4; WebSockets para tiempo real."
              />
              <StackCard
                icon={<Database className="w-6 h-6" />}
                title="Datos & DevOps"
                desc="PostgreSQL (Neon/Supabase) + Prisma ORM. Vercel como runtime principal. Observabilidad completa con Sentry y OpenTelemetry."
              />
              <StackCard
                icon={<Sparkles className="w-6 h-6" />}
                title="IA/ML & Integraciones"
                desc="SD (A1111/ComfyUI), FLUX, LM Studio, Ollama, LangChain, CrewAI. Firebase Auth, Brevo, MercadoPago. Docker/Redis cuando es necesario."
              />
            </div>
          </div>
        </section>

        {/* ARTÍCULOS DESTACADOS */}
        <section id="articulos" className="py-16 md:py-24 bg-[#000000]">
          <div className="px-4 mx-auto max-w-7xl sm:px-6 lg:px-8">
            <h2 className="mb-12 text-3xl text-center text-white title-font md:text-4xl">
              Artículos recientes sobre IA
            </h2>

            <div className="grid grid-cols-1 gap-8 mb-8 md:grid-cols-2 lg:grid-cols-3">
              <ArticleCard
                title="Cómo funcionan los LLM: De la Tokenización al Transformer"
                excerpt="Análisis profundo de la arquitectura Transformer, mecanismos de auto-atención y el viaje probabilístico de la generación de texto."
                category="Arquitectura"
                readTime="18 min"
                href="/ia/blog/que-es-un-modelo-de-lenguaje"
              />
              <ArticleCard
                title="Seguridad en IA: Protegiendo el Diálogo"
                excerpt="Cómo los modelos modernos detectan y filtran contenido mediante RLHF, Red Teaming y escudos de moderación activa."
                category="Seguridad"
                readTime="16 min"
                href="/ia/herramientas/filtrado-ia"
              />
              <ArticleCard
                title="Modelos de Difusión Espacial"
                excerpt="Descubre la matemática detrás de Midjourney y Stable Diffusion: convirtiendo el ruido semántico en realismo fotográfico."
                category="Visión IA"
                readTime="14 min"
                href="/ia/blog/difusion-stable-diffusion"
              />
            </div>

            <div className="text-center">
              <Link
                href="/ia/blog?autor=pablo-cubides"
                className="inline-flex items-center gap-2 px-6 py-3 font-semibold text-[#000000] transition-colors rounded-lg bg-[#00efff] hover:bg-[#66f5ff]"
              >
                Ver todos los artículos de IA
                <ArrowRight className="w-4 h-4" />
              </Link>
            </div>
          </div>
        </section>

        {/* FAQ */}
        <section className="py-16 md:py-24">
          <div className="max-w-4xl px-4 mx-auto sm:px-6 lg:px-8">
            <h2 className="mb-10 text-3xl text-center text-white title-font md:text-4xl">
              Preguntas frecuentes sobre IA
            </h2>
            <div className="divide-y divide-[rgba(0,239,255,0.1)] rounded-xl border border-[rgba(0,239,255,0.1)] bg-[#10111A]">
              <Faq
                q="¿Qué construyes con LLMs y agentes?"
                a="Asistentes, automatizaciones y prototipos productivos con RAG/agentes, integrados a FastAPI y Next.js, con observabilidad completa y buenas prácticas de desarrollo."
              />
              <Faq
                q="¿Cómo abordas un MVP de IA?"
                a="Definición clara del caso de uso, diseño de arquitectura de pipelines y datos, prototipo funcional (API + UI), pruebas exhaustivas y despliegue en Vercel con monitoreo."
              />
              <Faq
                q="¿Ofreces consultoría técnica en IA?"
                a="Sí. Ofrezco asesorías y soluciones a medida, desde la exploración y el diseño hasta la implementación completa y el hand-off, y capacitación de equipos en tecnologías de IA modernas."
              />
            </div>
          </div>
        </section>

        {/* HERRAMIENTAS ESTUDIANTILES */}
        <section className="py-16 md:py-24 bg-[#000000]">
          <div className="px-4 mx-auto max-w-7xl sm:px-6 lg:px-8">
            <div className="mb-12 text-center">
              <h2 className="mb-4 text-3xl title-font md:text-4xl">
                Herramientas para el Aula y Estudiantes
              </h2>
              <p className="text-[#CCCCCC] max-w-2xl mx-auto">
                Recursos interactivos para enseñar, participar y mejorar tu
                experiencia de aprendizaje en IA y tecnología.
              </p>
            </div>

            <div className="grid max-w-5xl grid-cols-1 gap-8 mx-auto md:grid-cols-2 lg:grid-cols-3">
              {/* AquaQuiz */}
              <article className="bg-[#10111A] rounded-2xl p-6 border border-[rgba(0,239,255,0.1)] hover:border-[#00efff] transition-all duration-300 hover:shadow-lg group">
                <div className="flex items-center gap-3 mb-4">
                  <div className="w-12 h-12 rounded-lg bg-gradient-to-r from-[#00efff] to-[#0095FF] flex items-center justify-center">
                    <Trophy className="w-6 h-6 text-[#07111B]" />
                  </div>
                  <h3 className="text-xl font-bold group-hover:text-[#00efff] transition-colors">
                    AquaQuiz
                  </h3>
                </div>
                <p className="text-[#CCCCCC] mb-6 leading-relaxed">
                  Convierte las preguntas de clase en una partida en vivo y
                  registra la asistencia por código estudiantil.
                </p>
                <div className="mb-6 space-y-3">
                  <div className="flex items-center gap-2 text-sm">
                    <div className="w-2 h-2 rounded-full bg-[#00efff]"></div>
                    <span>Cuenta Aquatech o invitado</span>
                  </div>
                  <div className="flex items-center gap-2 text-sm">
                    <div className="w-2 h-2 rounded-full bg-[#0095FF]"></div>
                    <span>Código y apodo, sin nombre completo</span>
                  </div>
                  <div className="flex items-center gap-2 text-sm">
                    <div className="w-2 h-2 rounded-full bg-[#00efff]"></div>
                    <span>PIN, marcador y reporte CSV</span>
                  </div>
                </div>
                <Link
                  href="/ia/autor/herramientas/aquaquiz"
                  className="inline-flex items-center gap-2 w-full justify-center bg-gradient-to-r from-[#00efff] to-[#0095FF] text-[#07111B] font-bold py-3 px-4 rounded-lg hover:brightness-110 transition"
                >
                  <Trophy className="w-4 h-4" />
                  Abrir AquaQuiz
                </Link>
              </article>

              {/* Consulta tu Nota */}
              <article className="bg-[#10111A] rounded-2xl p-6 border border-[rgba(0,239,255,0.1)] hover:border-[#00efff] transition-all duration-300 hover:shadow-lg group">
                <div className="flex items-center gap-3 mb-4">
                  <div className="w-12 h-12 rounded-lg bg-gradient-to-r from-[#00efff] to-[#0095FF] flex items-center justify-center">
                    <FileText className="w-6 h-6 text-white" />
                  </div>
                  <h3 className="text-xl font-bold group-hover:text-[#00efff] transition-colors">
                    Consulta tu Nota
                  </h3>
                </div>
                <p className="text-[#CCCCCC] mb-6 leading-relaxed">
                  Revisa tus calificaciones, progreso y retroalimentación de
                  manera rápida y organizada.
                </p>
                <div className="mb-6 space-y-3">
                  <div className="flex items-center gap-2 text-sm">
                    <div className="w-2 h-2 rounded-full bg-[#00efff]"></div>
                    <span>Historial completo</span>
                  </div>
                  <div className="flex items-center gap-2 text-sm">
                    <div className="w-2 h-2 rounded-full bg-[#0095FF]"></div>
                    <span>Estadísticas detalladas</span>
                  </div>
                  <div className="flex items-center gap-2 text-sm">
                    <div className="w-2 h-2 rounded-full bg-[#00efff]"></div>
                    <span>Exportar reportes</span>
                  </div>
                </div>
                <Link
                  href="/ia/autor/herramientas/consulta-nota"
                  className="inline-flex items-center gap-2 w-full justify-center bg-gradient-to-r from-[#00efff] to-[#0095FF] text-[#07111B] font-bold py-3 px-4 rounded-lg hover:brightness-110 transition"
                >
                  <FileText className="w-4 h-4" />
                  Consultar Notas
                </Link>
              </article>

              {/* Ruleta Académica */}
              <article className="bg-[#10111A] rounded-2xl p-6 border border-[rgba(0,239,255,0.1)] hover:border-[#0095FF] transition-all duration-300 hover:shadow-lg group">
                <div className="flex items-center gap-3 mb-4">
                  <div className="w-12 h-12 rounded-lg bg-gradient-to-r from-[#0095FF] to-[#00efff] flex items-center justify-center">
                    <RotateCcw className="w-6 h-6 text-white" />
                  </div>
                  <h3 className="text-xl font-bold group-hover:text-[#0095FF] transition-colors">
                    Ruleta Académica
                  </h3>
                </div>
                <p className="text-[#CCCCCC] mb-6 leading-relaxed">
                  Carga preguntas desde CSV/Excel y juega con una ruleta
                  interactiva para dinámicas de clase.
                </p>
                <div className="mb-6 space-y-3">
                  <div className="flex items-center gap-2 text-sm">
                    <div className="w-2 h-2 rounded-full bg-[#0095FF]"></div>
                    <span>Carga CSV/XLSX</span>
                  </div>
                  <div className="flex items-center gap-2 text-sm">
                    <div className="w-2 h-2 rounded-full bg-[#00efff]"></div>
                    <span>Ruleta animada</span>
                  </div>
                  <div className="flex items-center gap-2 text-sm">
                    <div className="w-2 h-2 rounded-full bg-[#0095FF]"></div>
                    <span>Guarda conjuntos</span>
                  </div>
                </div>
                <Link
                  href="/ia/autor/herramientas/ruleta-academica"
                  className="inline-flex items-center gap-2 w-full justify-center bg-gradient-to-r from-[#0095FF] to-[#00efff] text-[#07111B] font-bold py-3 px-4 rounded-lg hover:brightness-110 transition"
                >
                  <RotateCcw className="w-4 h-4" />
                  Abrir Ruleta
                </Link>
              </article>

              {/* Aula Score */}
              <article className="bg-[#10111A] rounded-2xl p-6 border border-[rgba(0,239,255,0.1)] hover:border-[#00efff] transition-all duration-300 hover:shadow-lg group">
                <div className="flex items-center gap-3 mb-4">
                  <div className="w-12 h-12 rounded-lg bg-gradient-to-r from-[#00efff] to-[#0095FF] flex items-center justify-center">
                    <TrendingUp className="w-6 h-6 text-white" />
                  </div>
                  <h3 className="text-xl font-bold group-hover:text-[#00efff] transition-colors">
                    Aula Score
                  </h3>
                </div>
                <p className="text-[#CCCCCC] mb-6 leading-relaxed">
                  Scoreboard interactivo para gamificación en clase. Controla
                  grupos, puntos y tiempo en tiempo real.
                </p>
                <div className="mb-6 space-y-3">
                  <div className="flex items-center gap-2 text-sm">
                    <div className="w-2 h-2 rounded-full bg-[#00efff]"></div>
                    <span>Hasta 30 grupos</span>
                  </div>
                  <div className="flex items-center gap-2 text-sm">
                    <div className="w-2 h-2 rounded-full bg-[#0095FF]"></div>
                    <span>Temporizador</span>
                  </div>
                  <div className="flex items-center gap-2 text-sm">
                    <div className="w-2 h-2 rounded-full bg-[#00efff]"></div>
                    <span>Tema claro/oscuro</span>
                  </div>
                </div>
                <Link
                  href="/ia/autor/herramientas/aula-score"
                  className="inline-flex items-center gap-2 w-full justify-center bg-gradient-to-r from-[#00efff] to-[#0095FF] text-[#07111B] font-bold py-3 px-4 rounded-lg hover:brightness-110 transition"
                >
                  <TrendingUp className="w-4 h-4" />
                  Abrir Aula Score
                </Link>
              </article>

              {/* Proyectos de Investigación */}
              <article className="bg-[#10111A] rounded-2xl p-6 border border-[rgba(0,239,255,0.1)] hover:border-[#00efff] transition-all duration-300 hover:shadow-lg group">
                <div className="flex items-center gap-3 mb-4">
                  <div className="w-12 h-12 rounded-lg bg-gradient-to-r from-[#0095FF] to-[#00efff] flex items-center justify-center">
                    <Brain className="w-6 h-6 text-white" />
                  </div>
                  <h3 className="text-xl font-bold group-hover:text-[#00efff] transition-colors">
                    Proyectos de Investigación
                  </h3>
                </div>
                <p className="text-[#CCCCCC] mb-6 leading-relaxed">
                  Explora cupos abiertos de trabajos de grado y genera
                  borradores de correo para reunirte con Pablo.
                </p>
                <div className="mb-6 space-y-3">
                  <div className="flex items-center gap-2 text-sm">
                    <div className="w-2 h-2 rounded-full bg-[#00efff]"></div>
                    <span>Cupos actualizados</span>
                  </div>
                  <div className="flex items-center gap-2 text-sm">
                    <div className="w-2 h-2 rounded-full bg-[#0095FF]"></div>
                    <span>Borrador Outlook automático</span>
                  </div>
                  <div className="flex items-center gap-2 text-sm">
                    <div className="w-2 h-2 rounded-full bg-[#00efff]"></div>
                    <span>Líneas de agua & IA</span>
                  </div>
                </div>
                <Link
                  href="/ia/autor/herramientas/proyectos-investigacion"
                  className="inline-flex items-center gap-2 w-full justify-center bg-gradient-to-r from-[#0095FF] to-[#00efff] text-[#07111B] font-bold py-3 px-4 rounded-lg hover:brightness-110 transition"
                >
                  <Brain className="w-4 h-4" />
                  Ver Proyectos Abiertos
                </Link>
              </article>
            </div>
          </div>
        </section>

        {/* CTA COLABORACIÓN */}
        <section className="relative py-16 overflow-hidden text-white md:py-24 tech-gradient">
          <div className="absolute inset-0 pointer-events-none">
            <div className="absolute top-0 left-0 w-full h-full bg-gradient-to-r from-transparent via-white/5 to-transparent"></div>
          </div>

          <div className="relative px-4 mx-auto text-center max-w-7xl sm:px-6 lg:px-8">
            <h2 className="mb-4 text-3xl title-font md:text-4xl">
              ¿Construimos tu MVP de IA?
            </h2>
            <p className="max-w-2xl mx-auto mb-8 text-white/90">
              Desde la idea hasta el prototipo desplegado con tecnologías
              modernas de IA. Hablemos de tu caso de uso y de cómo ponerlo en
              producción con LLMs, RAG y agentes inteligentes.
            </p>
            <div className="flex flex-col justify-center gap-3 sm:flex-row">
              <a
                href={CONTACTO_MAILTO}
                className="inline-flex items-center justify-center rounded-lg bg-white px-8 py-3 font-bold text-[#07111B] hover:bg-gray-100 transition-colors"
              >
                <Mail className="w-5 h-5 mr-2" />
                Escribir sobre IA
              </a>
              <a
                href={LINKEDIN_AUTOR}
                target="_blank"
                rel="noopener noreferrer"
                className="inline-flex items-center justify-center px-8 py-3 font-bold text-white transition-colors border border-white rounded-lg hover:bg-white/10"
              >
                <Linkedin className="w-5 h-5 mr-2" />
                Conectar en LinkedIn
              </a>
            </div>
          </div>
        </section>
      </div>
    </>
  );
}
