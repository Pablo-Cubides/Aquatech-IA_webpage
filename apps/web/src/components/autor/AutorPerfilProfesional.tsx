import Link from "next/link";
import { ArrowRight, FileText, Linkedin, Mail } from "lucide-react";

/**
 * Bloque «qué problemas resuelvo y qué he hecho» de las páginas de autor (/ia/autor y /ambiental/autor), pensado para
 * que quien llega vea a la persona como profesional y le escriba. Sin formulario: solo un botón de contacto.
 *
 * Los TEXTOS los define cada página (props), no este componente: así Redacción edita en la página, junto al resto del
 * contenido del portal, y este archivo solo decide la presentación. Cada portal tiene su tema (IA oscuro, Ambiental
 * claro) con contraste revisado (texto ≥ 4,5:1, botones y enlaces ≥ 4,5:1) y foco visible.
 */

export type PortalAutor = "ia" | "ambiental";

export interface ProblemaResuelto {
  titulo: string;
  detalle: string;
}

export interface MuestraTrabajo {
  titulo: string;
  detalle: string;
  /** Enlace interno (ruta o ancla) a algo que YA está publicado en el sitio. */
  href: string;
}

export interface EnlaceAutor {
  etiqueta: string;
  href: string;
  /** Abre en otra pestaña (LinkedIn). */
  externo?: boolean;
  /** Descarga de archivo (CV). */
  descarga?: boolean;
}

export interface AutorPerfilProfesionalProps {
  portal: PortalAutor;
  titulo: string;
  tituloProblemas: string;
  problemas: ProblemaResuelto[];
  tituloMuestras: string;
  muestras: MuestraTrabajo[];
  /** Botón principal de contacto (mailto). */
  contacto: { etiqueta: string; href: string };
  /** LinkedIn y CV: enlaces secundarios. */
  enlaces: EnlaceAutor[];
  /** Una línea opcional (p. ej. consultoría, ponencias) que ya diga la página. */
  nota?: string;
}

const TEMAS = {
  ia: {
    seccion: "bg-[#000000] border-b border-[rgba(0,239,255,0.1)]",
    h2: "text-white",
    h3: "text-[#00efff]",
    tarjeta: "border border-[rgba(0,239,255,0.15)] bg-[#10111A]",
    problemaTitulo: "text-white",
    tarjetaTitulo: "text-white group-hover:text-[#00efff]",
    texto: "text-[#CCCCCC]",
    flecha: "text-[#00efff]",
    anilloTarjeta: "has-[:focus-visible]:outline-[#00efff]",
    botonPrincipal: "bg-[#00efff] text-[#000000] hover:bg-[#66f5ff] focus-visible:outline-[#00efff]",
    botonSecundario:
      "border border-[#00efff] text-[#00efff] hover:bg-white/5 focus-visible:outline-[#00efff]",
  },
  ambiental: {
    seccion: "bg-gray-50 border-b border-gray-200",
    h2: "text-[#023E8A]",
    h3: "text-[#005a8d]",
    tarjeta: "border border-gray-200 bg-white",
    problemaTitulo: "text-[#0D161C]",
    tarjetaTitulo: "text-[#0D161C] group-hover:text-[#005a8d]",
    texto: "text-gray-700",
    flecha: "text-[#005a8d]",
    anilloTarjeta: "has-[:focus-visible]:outline-[#005a8d]",
    botonPrincipal:
      "bg-gradient-to-r from-[#0077B6] to-[#047857] text-white hover:opacity-90 focus-visible:outline-[#005a8d]",
    botonSecundario:
      "border border-[#005a8d] text-[#005a8d] hover:bg-blue-50 focus-visible:outline-[#005a8d]",
  },
} as const;

export function AutorPerfilProfesional({
  portal,
  titulo,
  tituloProblemas,
  problemas,
  tituloMuestras,
  muestras,
  contacto,
  enlaces,
  nota,
}: AutorPerfilProfesionalProps) {
  const tema = TEMAS[portal];
  const idTitulo = "perfil-profesional-titulo";

  return (
    <section
      id="perfil-profesional"
      aria-labelledby={idTitulo}
      className={`py-8 md:py-10 ${tema.seccion}`}
    >
      <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
        <h2
          id={idTitulo}
          className={`mb-6 text-2xl font-bold md:text-3xl ${tema.h2} ${portal === "ia" ? "title-font" : ""}`}
        >
          {titulo}
        </h2>

        <div className="grid gap-8 lg:grid-cols-12 lg:gap-10">
          <div className="lg:col-span-5">
            <h3 className={`mb-3 text-sm font-semibold uppercase tracking-wide ${tema.h3}`}>
              {tituloProblemas}
            </h3>
            <ul className="space-y-3">
              {problemas.map((problema) => (
                <li key={problema.titulo} className={`rounded-xl px-4 py-3 ${tema.tarjeta}`}>
                  <p className={`font-semibold ${tema.problemaTitulo}`}>{problema.titulo}</p>
                  <p className={`mt-1 text-sm leading-relaxed ${tema.texto}`}>{problema.detalle}</p>
                </li>
              ))}
            </ul>
          </div>

          <div className="lg:col-span-7">
            <h3 className={`mb-3 text-sm font-semibold uppercase tracking-wide ${tema.h3}`}>
              {tituloMuestras}
            </h3>
            <ul className="space-y-3">
              {muestras.map((muestra) => (
                <li
                  key={muestra.href}
                  className={`group relative rounded-xl px-4 py-3 outline-offset-2 transition-colors has-[:focus-visible]:outline has-[:focus-visible]:outline-2 ${tema.anilloTarjeta} ${tema.tarjeta}`}
                >
                  <div className="flex items-start justify-between gap-3">
                    <Link
                      href={muestra.href}
                      className={`font-semibold outline-0 after:absolute after:inset-0 after:content-[''] ${tema.tarjetaTitulo}`}
                    >
                      {muestra.titulo}
                    </Link>
                    <ArrowRight
                      className={`mt-1 h-4 w-4 shrink-0 transition-transform group-hover:translate-x-1 ${tema.flecha}`}
                      aria-hidden="true"
                    />
                  </div>
                  <p className={`mt-1 text-sm leading-relaxed ${tema.texto}`}>{muestra.detalle}</p>
                </li>
              ))}
            </ul>
          </div>
        </div>

        <div className="mt-6 flex flex-col gap-4 lg:flex-row lg:items-center">
          <div className="flex flex-col gap-3 sm:flex-row">
            <a
              href={contacto.href}
              className={`inline-flex items-center justify-center rounded-lg px-6 py-3 font-semibold outline-offset-2 transition-colors focus-visible:outline focus-visible:outline-2 ${tema.botonPrincipal}`}
            >
              <Mail className="mr-2 h-5 w-5" aria-hidden="true" />
              {contacto.etiqueta}
            </a>
            {enlaces.map((enlace) => (
              <a
                key={enlace.href}
                href={enlace.href}
                {...(enlace.externo ? { target: "_blank", rel: "noopener noreferrer" } : {})}
                {...(enlace.descarga ? { download: true } : {})}
                className={`inline-flex items-center justify-center rounded-lg px-6 py-3 font-semibold outline-offset-2 transition-colors focus-visible:outline focus-visible:outline-2 ${tema.botonSecundario}`}
              >
                {enlace.descarga ? (
                  <FileText className="mr-2 h-5 w-5" aria-hidden="true" />
                ) : (
                  <Linkedin className="mr-2 h-5 w-5" aria-hidden="true" />
                )}
                {enlace.etiqueta}
              </a>
            ))}
          </div>
          {nota ? <p className={`text-sm leading-relaxed lg:max-w-md ${tema.texto}`}>{nota}</p> : null}
        </div>
      </div>
    </section>
  );
}
