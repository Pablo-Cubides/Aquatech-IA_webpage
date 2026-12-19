import { safeJsonLd } from "@/lib/security/safe-json-ld";
import { AutorPerfilProfesional } from "@/components/autor/AutorPerfilProfesional";
import { CONTACTO_MAILTO, LINKEDIN_AUTOR } from "@/lib/site-config";
import type { Metadata } from "next";
import Link from "next/link";
import { spaceGrotesk } from "@/lib/fonts";
import {
  ChevronRight,
  ArrowLeft,
  ArrowRight,
  Cpu,
  Mail,
  Linkedin,
  Droplets,
  Microscope,
  TrendingUp,
  FlaskConical,
  Database,
  FileText,
  RotateCcw,
  BookOpen,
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
  href: string;
  imageSrc: string;
  imageAlt: string;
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
  <div className="bg-white border border-gray-200 p-6 rounded-xl hover:border-[#0077B6] transition-colors">
    <div className="text-[#047857] mb-4">{icon}</div>
    <h3 className="text-xl font-semibold text-[#0D161C] mb-3">{title}</h3>
    <p className="text-gray-600">{desc}</p>
  </div>
);

const ProjectCard: React.FC<ProjectCardProps> = ({
  title,
  desc,
  href,
  imageSrc,
  imageAlt,
}) => (
  <Link
    href={href}
    className="group block bg-white border border-gray-200 rounded-xl overflow-hidden hover:border-[#0077B6] transition-colors"
  >
    <div className="aspect-video relative overflow-hidden">
      <img
        src={imageSrc}
        alt={imageAlt}
        className="w-full h-full object-cover"
      />
    </div>
    <div className="p-6">
      <h3 className="text-xl font-semibold text-[#0D161C] mb-3 group-hover:text-[#0077B6] transition-colors">
        {title}
      </h3>
      <p className="text-gray-600">{desc}</p>
    </div>
  </Link>
);

const StackCard: React.FC<StackCardProps> = ({ icon, title, desc }) => (
  <div className="bg-white border border-gray-200 p-6 rounded-xl hover:border-[#0077B6] transition-colors">
    <div className="text-[#047857] mb-4">{icon}</div>
    <h3 className="text-lg font-semibold text-[#0D161C] mb-2">{title}</h3>
    <p className="text-gray-600 text-sm">{desc}</p>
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
    className="group bg-white border border-gray-200 rounded-xl p-6 hover:border-[#0077B6] transition-colors"
  >
    <div className="flex items-center gap-2 mb-3">
      <span className="bg-[#E8F5E8] text-[#047857] text-xs px-2 py-1 rounded">
        {category}
      </span>
      <span className="text-gray-500 text-sm">{readTime}</span>
    </div>
    <h3 className="text-xl font-semibold text-[#0D161C] mb-3 group-hover:text-[#0077B6] transition-colors">
      {title}
    </h3>
    <p className="text-gray-600 text-sm">{excerpt}</p>
  </Link>
);

const Faq: React.FC<FaqProps> = ({ q, a }) => (
  <details className="group bg-white border border-gray-200 rounded-lg p-6">
    <summary className="flex justify-between items-center cursor-pointer font-semibold text-[#0D161C] group-open:text-[#0077B6]">
      {q}
      <ChevronRight className="w-5 h-5 group-open:rotate-90 transition-transform" />
    </summary>
    <p className="text-gray-600 mt-4">{a}</p>
  </details>
);

export const metadata: Metadata = {
  title:
    "Pablo Cubides: científico ambiental y del agua | AquatechIA",
  description:
    "Pablo Cubides, ingeniero químico y M. Sc. en Ingeniería Ambiental. Docente e investigador en recurso hídrico, PTAP/PTAR y calidad del agua ISO/IEC 17025.",
  openGraph: {
    title: "Pablo Cubides — Científico ambiental y especialista en agua",
    description:
      "Pablo Cubides, ingeniero químico y M. Sc. en Ingeniería Ambiental. Docente e investigador en recurso hídrico, PTAP/PTAR y calidad del agua ISO/IEC 17025.",
    url: "https://aquatechia.com/ambiental/autor",
    siteName: "AquatechIA",
    images: [
      {
        url: "/images/portal-ambiental/autor/pablo-cubides-2.png",
        width: 800,
        height: 600,
        alt: "Retrato de Pablo Cubides",
      },
    ],
    locale: "es_ES",
    type: "profile",
  },
  twitter: {
    card: "summary_large_image",
    title: "Pablo Cubides — Científico ambiental y especialista en agua",
    description:
      "Perfil de Pablo Cubides, autor en AquatechIA. Ingeniero Químico y M. Sc. en Ingeniería Ambiental.",
    images: ["/images/portal-ambiental/autor/pablo-cubides-2.png"],
  },
};

export default function AmbientalAutorPage() {
  const personJsonLd = {
    "@context": "https://schema.org",
    "@type": "Person",
    name: "Pablo Cubides",
    jobTitle:
      "Científico ambiental · Ingeniero Químico · M. Sc. en Ingeniería Ambiental",
    description:
      "Docente e investigador especializado en gestión integral del recurso hídrico, tratamientos de agua, calidad del agua y optimización de procesos ambientales.",
    email: CONTACTO_MAILTO,
    sameAs: ["https://www.linkedin.com/in/pacubidesg/"],
    worksFor: {
      "@type": "Organization",
      name: "AquatechIA",
      url: "https://aquatechia.com",
    },
    knowsAbout: [
      "PTAP",
      "PTAR",
      "Calidad del agua",
      "ISO/IEC 17025",
      "Gestión integral del agua",
      "Humedales artificiales",
      "Coagulación/Floculación",
      "Teledetección",
      "Modelación hidrológica",
      "Sostenibilidad ambiental",
    ],
  };

  const faqJsonLd = {
    "@context": "https://schema.org",
    "@type": "FAQPage",
    mainEntity: [
      {
        "@type": "Question",
        name: "¿Qué tipo de servicios de consultoría ofreces?",
        acceptedAnswer: {
          "@type": "Answer",
          text: "Asesorías y consultoría estratégica en gestión hídrica, diseño/operación de PTAP/PTAR, modelos predictivos, análisis geoespacial y sistemas de monitoreo con aseguramiento de calidad, y soluciones a medida.",
        },
      },
      {
        "@type": "Question",
        name: "¿Estás disponible para ponencias, talleres o capacitaciones?",
        acceptedAnswer: {
          "@type": "Answer",
          text: "Sí. Ponencias, talleres técnicos y capacitaciones sobre agua, calidad, optimización de procesos y herramientas de análisis.",
        },
      },
      {
        "@type": "Question",
        name: "¿En qué proyectos de investigación colaboras?",
        acceptedAnswer: {
          "@type": "Answer",
          text: "Investigación aplicada en calidad del agua, PTAP/PTAR, eventos extremos, reúso con humedales y teledetección para monitoreo ambiental.",
        },
      },
    ],
  };

  return (
    <>
      {/* JSON-LD SEO */}
      <script
        type="application/ld+json"
        dangerouslySetInnerHTML={{ __html: safeJsonLd(personJsonLd) }}
      />
      <script
        type="application/ld+json"
        dangerouslySetInnerHTML={{ __html: safeJsonLd(faqJsonLd) }}
      />

      <div className="min-h-screen bg-[#F5F9F8] text-gray-600">
        {/* Header con breadcrumb */}
        <header className="bg-white/80 backdrop-blur border-b border-gray-200 sticky top-0 z-40">
          <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
            <div className="flex items-center justify-between h-16">
              <nav aria-label="Breadcrumb" className="text-sm">
                <ol className="flex items-center space-x-2">
                  <li>
                    <Link
                      href="/ambiental"
                      className="text-gray-500 hover:text-[#0077B6] transition-colors"
                    >
                      Portal Ambiental
                    </Link>
                  </li>
                  <li>
                    <ChevronRight className="w-4 h-4 text-gray-400" />
                  </li>
                  <li>
                    <Link
                      href="/ambiental/blog"
                      className="text-gray-500 hover:text-[#0077B6] transition-colors"
                    >
                      Blog
                    </Link>
                  </li>
                  <li>
                    <ChevronRight className="w-4 h-4 text-gray-400" />
                  </li>
                  <li className="font-medium text-[#0077B6]">Pablo Cubides</li>
                </ol>
              </nav>

              <Link
                href="/ambiental/blog"
                className="inline-flex items-center gap-2 px-4 py-2 text-sm font-medium text-[#0077B6] hover:bg-blue-50 rounded-lg transition-colors"
              >
                <ArrowLeft className="w-4 h-4" />
                Volver al Blog
              </Link>
            </div>
          </div>
        </header>

        {/* HERO Section */}
        <section className="py-8 md:py-12 border-b border-gray-200 bg-white">
          <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8 grid grid-cols-1 lg:grid-cols-12 gap-10 items-center relative">
            <div className="lg:col-span-7">
              {/* Logo Aquatech */}
              <div className="mb-4">
                <img
                  src="/images/logo-aquatech.png"
                  alt="Aquatech IA"
                  className="h-16 w-auto object-contain"
                />
              </div>

              <div className="mb-4">
                <span className="inline-flex items-center px-3 py-1 rounded-full text-sm font-medium bg-gradient-to-r from-[#0077B6] to-[#047857] text-white">
                  <Droplets className="w-4 h-4 mr-1" />
                  Especialista Ambiental
                </span>
              </div>

              <h1
                className={`${spaceGrotesk.className} text-4xl md:text-5xl lg:text-6xl font-bold text-[#0D161C] leading-tight`}
              >
                Pablo Cubides
              </h1>
              <p className="mt-3 text-lg md:text-xl text-[#0D161C] font-medium">
                Ingeniero Químico · M. Sc. en Ingeniería Ambiental · Docente
                universitario · Investigador en gestión y tratamientos del agua
              </p>

              <p className="mt-4 text-gray-600 max-w-2xl leading-relaxed">
                Gestión integral del recurso hídrico, PTAP/PTAR, calidad del
                agua para usos doméstico, agrícola e industrial y optimización
                de procesos ambientales con aseguramiento de calidad.
              </p>

              <div className="mt-6 flex flex-col sm:flex-row gap-3">
                <a
                  href={CONTACTO_MAILTO}
                  className="inline-flex items-center justify-center rounded-lg bg-gradient-to-r from-[#0077B6] to-[#047857] px-6 py-3 font-semibold text-white hover:opacity-90 transition-opacity"
                >
                  <Mail className="w-5 h-5 mr-2" />
                  Contactar
                </a>
                <a
                  href={LINKEDIN_AUTOR}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="inline-flex items-center justify-center rounded-lg border border-[#0077B6] text-[#0077B6] px-6 py-3 font-semibold hover:bg-blue-50 transition-colors"
                >
                  <Linkedin className="w-5 h-5 mr-2" />
                  LinkedIn
                </a>
                <a
                  href="/cv/pablo-cubides-ambiental.pdf"
                  download
                  className="inline-flex items-center justify-center rounded-lg border border-gray-300 px-6 py-3 font-semibold hover:bg-gray-50 transition-colors text-[#0D161C]"
                >
                  <FileText className="w-5 h-5 mr-2" />
                  Descargar CV
                </a>
              </div>

              <div className="mt-5 grid grid-cols-3 gap-6 text-center">
                <div>
                  <p
                    className={`${spaceGrotesk.className} text-3xl font-bold text-[#0D161C]`}
                  >
                    +35
                  </p>
                  <p className="text-sm">Proyectos</p>
                </div>
                <div>
                  <p
                    className={`${spaceGrotesk.className} text-3xl font-bold text-[#0D161C]`}
                  >
                    10+
                  </p>
                  <p className="text-sm">Años de experiencia</p>
                </div>
                <div>
                  <p
                    className={`${spaceGrotesk.className} text-3xl font-bold text-[#0D161C]`}
                  >
                    15
                  </p>
                  <p className="text-sm">Publicaciones</p>
                </div>
              </div>
            </div>

            <div className="lg:col-span-5 flex justify-center lg:justify-end">
              <div className="relative w-48 h-48 sm:w-64 sm:h-64 lg:w-80 lg:h-80 bg-gradient-to-br from-[#E8F4F8] to-[#F0FDF4] rounded-full border-4 border-[#0077B6] shadow-xl flex items-center justify-center overflow-hidden">
                <img
                  src="/images/portal-ambiental/autor/pablo-cubides-2.png"
                  alt="Retrato de Pablo Cubides - Especialista Ambiental"
                  className="w-full h-full object-contain"
                />
              </div>
            </div>
          </div>
        </section>

        {/* PERFIL PROFESIONAL (RED-012, AUD-006): para quien llegó por matrices, IRCA o normativa.
            Servicios confirmados por Andrés el 19-dic: asesorías, capacitaciones, soluciones a medida, ponencias y talleres. Sin cursos, precios ni promesas. */}
        <AutorPerfilProfesional
          portal="ambiental"
          titulo="Cómo puedo ayudar"
          tituloProblemas="Si llegaste con una de estas preguntas"
          problemas={[
            {
              titulo: "Evaluar el impacto ambiental de un proyecto",
              detalle: "Las matrices de Leopold y Conesa, explicadas, con un generador de matrices en el portal.",
            },
            {
              titulo: "Calcular el IRCA y otros índices de calidad del agua",
              detalle: "Una calculadora gratuita del IRCA, el WQI y el DWQI, con el método y sus límites explicados.",
            },
            {
              titulo: "Encontrar la norma ambiental que aplica",
              detalle: "Un navegador de normas por país y dominio, con enlace a la publicación oficial.",
            },
            {
              titulo: "Tratamiento de agua y calidad del dato",
              detalle: "Diseño, operación y mejora de PTAP/PTAR, reúso del agua y aseguramiento de calidad bajo ISO/IEC 17025.",
            },
          ]}
          tituloMuestras="Trabajo que puedes abrir"
          muestras={[
            {
              titulo: "Calculadora de índices de calidad del agua",
              detalle: "IRCA, WQI y DWQI desde un archivo CSV, TXT o Excel, con la fórmula de cada índice y, para el IRCA, la norma que lo establece.",
              href: "/ambiental/herramientas/indice-calidad-agua",
            },
            {
              titulo: "Matrices de impacto ambiental",
              detalle: "Generador de matrices con las metodologías de Leopold, Conesa y Battelle-Columbus.",
              href: "/ambiental/herramientas/generador-matrices",
            },
            {
              titulo: "Proyecto MEGIA: gestión integral del agua",
              detalle: "Un proyecto de gestión integral del agua; el artículo cuenta lo que ya se puede publicar.",
              href: "/ambiental/blog/paradoja-agua-valle-medio-magdalena-proyecto-megia",
            },
          ]}
          contacto={{ etiqueta: "Contactar", href: CONTACTO_MAILTO }}
          enlaces={[
            { etiqueta: "LinkedIn", href: LINKEDIN_AUTOR, externo: true },
            { etiqueta: "Descargar CV", href: "/cv/pablo-cubides-ambiental.pdf", descarga: true },
          ]}
          nota="Ofrezco asesorías, capacitaciones, soluciones a medida, ponencias y talleres técnicos. Si tienes un caso concreto de agua, calidad o impacto ambiental, escríbeme y vemos si puedo ayudarte."
        />

        {/* Resumen ejecutivo */}
        <section className="py-16 md:py-24 bg-gray-50">
          <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8 grid lg:grid-cols-12 gap-10 items-center">
            <div className="lg:col-span-7">
              <h2
                className={`${spaceGrotesk.className} text-3xl md:text-4xl mb-6 text-[#023E8A]`}
              >
                Acerca de mí
              </h2>
              <div className="space-y-4 text-gray-600 leading-relaxed">
                <p>
                  Docente e investigador colombiano especializado en gestión del
                  recurso hídrico, tratamientos de agua (potable, residual y
                  reúso), calidad del agua para distintos usos y optimización de
                  procesos ambientales. Experiencia en docencia, dirección y
                  coordinación académica, trabajo de laboratorio con
                  aseguramiento de calidad y proyectos de investigación aplicada
                  de alcance nacional e interinstitucional.
                </p>
                <p>
                  Foco actual en: (1) diseño, operación y mejora de PTAP/PTAR y
                  soluciones de tratamiento; (2) evaluación tecnológica y
                  desempeño; (3) gestión integral del agua con información
                  multi-fuente para la toma de decisiones; (4) formación
                  universitaria basada en problemas reales del territorio.
                </p>
                <ul className="list-disc ml-5 space-y-2">
                  <li>Gestión integral del agua y apoyo a decisiones.</li>
                  <li>Calidad del agua: criterios, monitoreo y análisis.</li>
                  <li>
                    Reúso y tecnologías naturales (p. ej., humedales
                    artificiales).
                  </li>
                  <li>Aseguramiento de calidad bajo ISO/IEC 17025.</li>
                </ul>
              </div>
            </div>
            <div className="lg:col-span-5">
              <div className="rounded-xl overflow-hidden shadow-lg border border-gray-200">
                <img
                  src="/images/portal-ambiental/autor/fotos-lab.webp"
                  alt="Pablo Cubides en laboratorio"
                  className="w-full h-96 object-cover"
                />
              </div>
            </div>
          </div>
        </section>

        {/* Competencias clave */}
        <section className="py-16 md:py-24 bg-white">
          <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
            <h2
              className={`${spaceGrotesk.className} text-3xl md:text-4xl text-[#023E8A] text-center mb-10`}
            >
              Áreas de especialidad
            </h2>

            <div className="flex flex-wrap justify-center gap-2 md:gap-3 mb-10">
              {[
                "Gestión integral del agua",
                "PTAP/PTAR",
                "Calidad del agua",
                "Humedales artificiales",
                "Evaluación tecnológica",
                "Optimización de procesos",
                "ISO/IEC 17025",
                "Análisis estadístico",
                "Teledetección",
                "Modelización hidrológica",
              ].map((tag) => (
                <span
                  key={tag}
                  className="inline-flex items-center rounded-full bg-white px-4 py-2 text-sm shadow-sm border border-gray-200 text-gray-700 hover:border-[#0077B6] transition-colors"
                >
                  {tag}
                </span>
              ))}
            </div>

            <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
              <ExpertiseCard
                icon={<FlaskConical className="w-8 h-8" />}
                title="Tratamientos de agua"
                desc="Diseño/operación de PTAP/PTAR y soluciones de reúso. Procesos: coagulación/floculación, sedimentación, filtración, desinfección, adsorción y tecnologías naturales."
              />
              <ExpertiseCard
                icon={<Microscope className="w-8 h-8" />}
                title="Calidad y trazabilidad"
                desc="Aseguramiento de la calidad bajo ISO/IEC 17025: trazabilidad, QA/QC, validación y reporte técnico en laboratorio y campo."
              />
              <ExpertiseCard
                icon={<TrendingUp className="w-8 h-8" />}
                title="Optimización y datos"
                desc="Diagnóstico, control y mejora continua apoyados en análisis estadístico y datos multi-fuente para decisiones robustas."
              />
            </div>
          </div>
        </section>

        {/* Proyectos destacados */}
        <section id="proyectos" className="py-16 md:py-24 bg-gray-50">
          <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
            <h2
              className={`${spaceGrotesk.className} text-3xl md:text-4xl text-[#023E8A] text-center mb-12`}
            >
              Proyectos destacados
            </h2>

            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-8">
              <ProjectCard
                title="Proyecto MEGIA: Gestión Integral del Agua"
                desc="Evaluación de tecnologías híbridas (Electrocoagulación + MBR + Ósmosis) para el reúso de aguas de producción en el sector agrícola."
                href="/ambiental/blog/paradoja-agua-valle-medio-magdalena-proyecto-megia"
                imageSrc="https://res.cloudinary.com/lv3hwy1f/image/upload/v1793701246/articulos/aquatech-ambiental/megia-planta.jpg"
                imageAlt="Planta de tratamiento Proyecto MEGIA"
              />

              <ProjectCard
                title="Desafíos y Mecanismos de Tratamiento Avanzado para Aguas de Riego: Gestión de Contaminantes Emergentes"
                desc="Gestión de contaminantes emergentes y fármacos mediante procesos de oxidación avanzada para asegurar la inocuidad en la Sabana de Bogotá."
                href="/ambiental/blog/desafios-mecanismos-tratamiento-aguas-riego"
                imageSrc="https://res.cloudinary.com/lv3hwy1f/image/upload/v1793701243/articulos/aquatech-ambiental/tratamiento-riego.jpg"
                imageAlt="Sistema de tratamiento para aguas de riego"
              />
              <ProjectCard
                title="Bioadsorbentes: Borra de Café"
                desc="Investigación aplicada en economía circular para la remoción de metales pesados (Cromo VI) y nitratos usando residuos del café."
                href="/ambiental/blog/superpoder-borra-cafe-limpiar-agua"
                imageSrc="/images/portal-ambiental/blog/cafe-filtro.png"
                imageAlt="Investigación con borra de café"
              />
            </div>
          </div>
        </section>

        {/* Herramientas estudiantiles */}
        <section className="py-16 md:py-24 bg-white">
          <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
            <h2
              className={`${spaceGrotesk.className} text-3xl md:text-4xl text-[#023E8A] text-center mb-12`}
            >
              Herramientas de estudiante
            </h2>
            <p className="text-center text-gray-600 mb-12 max-w-2xl mx-auto">
              Recursos desarrollados para apoyar el aprendizaje y la formación
              en ingeniería ambiental
            </p>

            <div className="grid md:grid-cols-2 lg:grid-cols-3 gap-8 max-w-5xl mx-auto">
              {/* Consulta tu Nota */}
              <article className="bg-white rounded-2xl p-6 border border-gray-200 hover:border-[#0077B6] transition-all duration-300 hover:shadow-lg group">
                <div className="flex items-center gap-3 mb-4">
                  <div className="w-12 h-12 rounded-lg bg-gradient-to-r from-[#0077B6] to-[#047857] flex items-center justify-center">
                    <FileText className="w-6 h-6 text-white" />
                  </div>
                  <h3 className="text-xl font-bold group-hover:text-[#0077B6] transition-colors text-[#0D161C]">
                    Consulta tu Nota
                  </h3>
                </div>
                <p className="text-gray-600 mb-6 leading-relaxed">
                  Revisa tus calificaciones, progreso y retroalimentación de
                  manera rápida y organizada.
                </p>
                <div className="space-y-3 mb-6">
                  <div className="flex items-center gap-2 text-sm">
                    <div className="w-2 h-2 rounded-full bg-[#0077B6]"></div>
                    <span className="text-gray-700">Historial completo</span>
                  </div>
                  <div className="flex items-center gap-2 text-sm">
                    <div className="w-2 h-2 rounded-full bg-[#047857]"></div>
                    <span className="text-gray-700">
                      Estadísticas detalladas
                    </span>
                  </div>
                  <div className="flex items-center gap-2 text-sm">
                    <div className="w-2 h-2 rounded-full bg-[#0077B6]"></div>
                    <span className="text-gray-700">Exportar reportes</span>
                  </div>
                </div>
                <Link
                  href="/ambiental/autor/herramientas/consulta-nota"
                  className="inline-flex items-center gap-2 w-full justify-center bg-gradient-to-r from-[#0077B6] to-[#047857] text-white font-semibold py-3 px-4 rounded-lg hover:opacity-90 transition-opacity"
                >
                  <FileText className="w-4 h-4" />
                  Consultar Notas
                </Link>
              </article>

              {/* Ruleta Académica */}
              <article className="bg-white rounded-2xl p-6 border border-gray-200 hover:border-[#0077B6] transition-all duration-300 hover:shadow-lg group">
                <div className="flex items-center gap-3 mb-4">
                  <div className="w-12 h-12 rounded-lg bg-gradient-to-r from-[#047857] to-[#0077B6] flex items-center justify-center">
                    <RotateCcw className="w-6 h-6 text-white" />
                  </div>
                  <h3 className="text-xl font-bold group-hover:text-[#0077B6] transition-colors text-[#0D161C]">
                    Ruleta Académica
                  </h3>
                </div>
                <p className="text-gray-600 mb-6 leading-relaxed">
                  Carga preguntas desde CSV/Excel y juega con una ruleta
                  interactiva para dinámicas de clase.
                </p>
                <div className="space-y-3 mb-6">
                  <div className="flex items-center gap-2 text-sm">
                    <div className="w-2 h-2 rounded-full bg-[#047857]"></div>
                    <span className="text-gray-700">Carga CSV/XLSX</span>
                  </div>
                  <div className="flex items-center gap-2 text-sm">
                    <div className="w-2 h-2 rounded-full bg-[#0077B6]"></div>
                    <span className="text-gray-700">Ruleta animada</span>
                  </div>
                  <div className="flex items-center gap-2 text-sm">
                    <div className="w-2 h-2 rounded-full bg-[#047857]"></div>
                    <span className="text-gray-700">Guarda conjuntos</span>
                  </div>
                </div>
                <Link
                  href="/ambiental/autor/herramientas/ruleta-academica"
                  className="inline-flex items-center gap-2 w-full justify-center bg-gradient-to-r from-[#047857] to-[#0077B6] text-white font-semibold py-3 px-4 rounded-lg hover:opacity-90 transition-opacity"
                >
                  <RotateCcw className="w-4 h-4" />
                  Abrir Ruleta
                </Link>
              </article>

              {/* Aula Score */}
              <article className="bg-white rounded-2xl p-6 border border-gray-200 hover:border-[#0077B6] transition-all duration-300 hover:shadow-lg group">
                <div className="flex items-center gap-3 mb-4">
                  <div className="w-12 h-12 rounded-lg bg-gradient-to-r from-[#0077B6] to-[#047857] flex items-center justify-center">
                    <TrendingUp className="w-6 h-6 text-white" />
                  </div>
                  <h3 className="text-xl font-bold group-hover:text-[#0077B6] transition-colors text-[#0D161C]">
                    Aula Score
                  </h3>
                </div>
                <p className="text-gray-600 mb-6 leading-relaxed">
                  Scoreboard interactivo para gamificación en clase. Controla
                  grupos, puntos y tiempo en tiempo real.
                </p>
                <div className="space-y-3 mb-6">
                  <div className="flex items-center gap-2 text-sm">
                    <div className="w-2 h-2 rounded-full bg-[#0077B6]"></div>
                    <span className="text-gray-700">Hasta 30 grupos</span>
                  </div>
                  <div className="flex items-center gap-2 text-sm">
                    <div className="w-2 h-2 rounded-full bg-[#047857]"></div>
                    <span className="text-gray-700">Temporizador</span>
                  </div>
                  <div className="flex items-center gap-2 text-sm">
                    <div className="w-2 h-2 rounded-full bg-[#0077B6]"></div>
                    <span className="text-gray-700">Tema claro/oscuro</span>
                  </div>
                </div>
                <Link
                  href="/ambiental/autor/herramientas/aula-score"
                  className="inline-flex items-center gap-2 w-full justify-center bg-gradient-to-r from-[#0077B6] to-[#047857] text-white font-semibold py-3 px-4 rounded-lg hover:opacity-90 transition-opacity"
                >
                  <TrendingUp className="w-4 h-4" />
                  Abrir Aula Score
                </Link>
              </article>

              <article className="bg-white rounded-2xl p-6 border border-gray-200 hover:border-[#0077B6] transition-all duration-300 hover:shadow-lg">
                <h3 className="text-xl font-bold text-[#0D161C] mb-4">AquaQuiz</h3>
                <p className="text-gray-600 mb-6 leading-relaxed">Preguntas y participación en vivo para clases.</p>
                <Link href="/ambiental/autor/herramientas/aquaquiz" className="inline-flex items-center justify-center w-full rounded-lg bg-[#006390] text-white font-semibold py-3 px-4 hover:bg-[#004d70]">Abrir AquaQuiz</Link>
              </article>

              {/* Proyectos de Investigación */}
              <article className="bg-white rounded-2xl p-6 border border-gray-200 hover:border-[#0077B6] transition-all duration-300 hover:shadow-lg group">
                <div className="flex items-center gap-3 mb-4">
                  <div className="w-12 h-12 rounded-lg bg-gradient-to-r from-[#047857] to-[#0077B6] flex items-center justify-center">
                    <BookOpen className="w-6 h-6 text-white" />
                  </div>
                  <h3 className="text-xl font-bold group-hover:text-[#0077B6] transition-colors text-[#0D161C]">
                    Proyectos de Investigación
                  </h3>
                </div>
                <p className="text-gray-600 mb-6 leading-relaxed">
                  Explora cupos abiertos de trabajos de grado y genera borradores de correo para reunirte con Pablo.
                </p>
                <div className="space-y-3 mb-6">
                  <div className="flex items-center gap-2 text-sm">
                    <div className="w-2 h-2 rounded-full bg-[#047857]"></div>
                    <span className="text-gray-700">Cupos actualizados</span>
                  </div>
                  <div className="flex items-center gap-2 text-sm">
                    <div className="w-2 h-2 rounded-full bg-[#0077B6]"></div>
                    <span className="text-gray-700">Borrador Outlook automático</span>
                  </div>
                  <div className="flex items-center gap-2 text-sm">
                    <div className="w-2 h-2 rounded-full bg-[#047857]"></div>
                    <span className="text-gray-700">Líneas de agua & IA</span>
                  </div>
                </div>
                <Link
                  href="/ambiental/autor/herramientas/proyectos-investigacion"
                  className="inline-flex items-center gap-2 w-full justify-center bg-gradient-to-r from-[#047857] to-[#0077B6] text-white font-semibold py-3 px-4 rounded-lg hover:opacity-90 transition-opacity"
                >
                  <BookOpen className="w-4 h-4" />
                  Ver Proyectos Abiertos
                </Link>
              </article>
            </div>
          </div>
        </section>

        {/* Stack tecnológico */}
        <section className="py-16 md:py-24 bg-white">
          <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
            <h2
              className={`${spaceGrotesk.className} text-3xl md:text-4xl text-[#023E8A] text-center mb-10`}
            >
              Tecnologías y metodologías
            </h2>

            <div className="grid md:grid-cols-2 lg:grid-cols-4 gap-6">
              <StackCard
                icon={<Database className="w-6 h-6" />}
                title="GIS y Teledetección"
                desc="ArcGIS, QGIS, Google Earth Engine para análisis geoespacial"
              />
              <StackCard
                icon={<FlaskConical className="w-6 h-6" />}
                title="Laboratorio"
                desc="ISO/IEC 17025, métodos estándar de análisis"
              />
              <StackCard
                icon={<TrendingUp className="w-6 h-6" />}
                title="Modelación"
                desc="HEC-HMS, SWAT, modelos hidrológicos predictivos"
              />
              <StackCard
                icon={<Cpu className="w-6 h-6" />}
                title="Análisis de Datos"
                desc="R, Python, SPSS para análisis estadístico avanzado"
              />
            </div>
          </div>
        </section>

        {/* Artículos */}
        <section className="py-16 md:py-24 bg-gray-50">
          <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
            <div className="flex items-center justify-between mb-12">
              <div>
                <h2
                  className={`${spaceGrotesk.className} text-3xl md:text-4xl mb-4 text-[#023E8A]`}
                >
                  Artículos recientes
                </h2>
                <p className="text-gray-600">
                  Investigación y conocimiento aplicado en gestión ambiental
                </p>
              </div>
              <Link
                href="/ambiental/blog"
                className="text-[#0077B6] hover:text-[#047857] font-semibold flex items-center gap-2"
              >
                Ver todos
                <ArrowRight className="w-4 h-4" />
              </Link>
            </div>
            <div className="grid md:grid-cols-2 lg:grid-cols-3 gap-8">
              <ArticleCard
                title="Más allá del papel: El Cerebro Digital de la Gestión Ambiental"
                excerpt="Cómo las herramientas digitales y marcos ESG están transformando la sostenibilidad corporativa."
                category="Tecnología"
                readTime="12 min"
                href="/ambiental/blog/cerebro-digital-gestion-ambiental-esg"
              />
              <ArticleCard
                title="El Desafío del Agua en América Latina Rural"
                excerpt="Análisis de las brechas de acceso y calidad del agua en sectores rurales colombianos."
                category="Investigación"
                readTime="9 min"
                href="/ambiental/blog/desafio-agua-america-latina-rural-estadisticas"
              />
            </div>
          </div>
        </section>

        {/* FAQ */}
        <section className="py-16 md:py-24 bg-white">
          <div className="mx-auto max-w-4xl px-4 sm:px-6 lg:px-8">
            <h2
              className={`${spaceGrotesk.className} text-3xl md:text-4xl text-center mb-10 text-[#023E8A]`}
            >
              Preguntas frecuentes
            </h2>
            <div className="divide-y divide-gray-200 rounded-xl border border-gray-200 bg-white">
              <Faq
                q="¿Qué tipo de servicios de consultoría ofreces?"
                a="Asesorías y consultoría estratégica en gestión hídrica, diseño/operación de PTAP/PTAR, modelos predictivos, análisis geoespacial y sistemas de monitoreo con aseguramiento de calidad, y soluciones a medida."
              />
              <Faq
                q="¿Estás disponible para ponencias, talleres o capacitaciones?"
                a="Sí. Ofrezco ponencias, talleres técnicos y capacitaciones sobre agua, calidad, optimización de procesos y herramientas de análisis."
              />
              <Faq
                q="¿Cómo es tu enfoque de trabajo?"
                a="Enfoque por problemas, análisis de datos, calidad y trazabilidad, trabajo interdisciplinar y comunicación técnica clara."
              />
              <Faq
                q="¿Trabajas con empresas del sector privado?"
                a="Sí, trabajo con empresas de servicios públicos, consultoras ambientales y empresas del sector industrial que requieren optimización de procesos de tratamiento de agua."
              />
            </div>
          </div>
        </section>

        {/* CTA Colaboración */}
        <section className="py-16 md:py-24 bg-gradient-to-r from-[#0077B6] to-[#047857] text-white relative overflow-hidden">
          <div className="absolute inset-0 pointer-events-none opacity-10">
            <div className="absolute top-0 left-0 w-64 h-64 bg-white rounded-full blur-3xl"></div>
            <div className="absolute bottom-0 right-0 w-64 h-64 bg-white rounded-full blur-3xl"></div>
          </div>

          <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8 text-center relative">
            <h2
              className={`${spaceGrotesk.className} text-3xl md:text-4xl mb-4`}
            >
              ¿Colaboramos?
            </h2>
            <p className="max-w-2xl mx-auto mb-8 text-white">
              Abierto a proyectos, investigación aplicada y formación. Si tienes
              una idea, conversemos.
            </p>
            <div className="flex flex-col sm:flex-row gap-3 justify-center">
              <a
                href={CONTACTO_MAILTO}
                className="inline-flex items-center justify-center rounded-lg bg-white px-8 py-3 font-bold text-[#0077B6] hover:bg-gray-100 transition-colors"
              >
                <Mail className="w-5 h-5 mr-2" />
                Escríbeme
              </a>
              <a
                href={LINKEDIN_AUTOR}
                target="_blank"
                rel="noopener noreferrer"
                className="inline-flex items-center justify-center rounded-lg border border-white px-8 py-3 font-bold text-white hover:bg-white/10 transition-colors"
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
