import Link from "next/link";

export type FooterPortal = "ia" | "ambiental";

// Lo unico que cambia entre el pie del portal IA y el del Ambiental: tema (clases),
// textos y prefijo de rutas. La estructura y los enlaces son comunes.
interface FooterConfig {
  routeBase: string;
  navAria: string;
  resourcesAria: string;
  cls: {
    footer: string;
    brand: string;
    text: string;
    socialLink: string;
    heading: string;
    navLink: string;
    copyright: string;
    copyrightText?: string;
    legalLink: string;
  };
}

const FOOTER_CONFIG: Record<FooterPortal, FooterConfig> = {
  ia: {
    routeBase: "/ia",
    navAria: "Navegación del mapa del sitio IA",
    resourcesAria: "Navegación de recursos de IA",
    cls: {
      footer:
        "bg-gray-950 py-16 text-[#E5E5E5] border-t border-cyan-500/20",
      brand: "text-lg font-bold text-white",
      text: "text-sm text-[#E5E5E5]",
      socialLink:
        "text-[#E5E5E5] transition-colors duration-300 hover:text-cyan-400",
      heading: "text-sm font-bold uppercase tracking-wider text-white",
      navLink:
        "text-sm text-[#E5E5E5] transition-colors duration-300 hover:text-cyan-400",
      copyright: "mt-16 border-t border-white/10 pt-8 text-center text-sm",
      legalLink: "underline hover:text-[#00EFFF] transition-colors",
    },
  },
  ambiental: {
    routeBase: "/ambiental",
    navAria: "Navegación del mapa del sitio de Ambiental",
    resourcesAria: "Navegación de recursos de Ambiental",
    cls: {
      footer: "bg-white py-16 text-gray-700 border-t border-blue-600/20",
      brand: "text-lg font-bold text-black",
      text: "text-sm text-gray-700",
      socialLink:
        "text-gray-700 transition-colors duration-300 hover:text-blue-600",
      heading: "text-sm font-bold uppercase tracking-wider text-black",
      navLink:
        "text-sm text-gray-700 transition-colors duration-300 hover:text-blue-600",
      copyright: "mt-16 border-t border-gray-200 pt-8 text-center text-sm",
      copyrightText: "text-gray-700",
      legalLink: "underline hover:text-[#0077B6] transition-colors",
    },
  },
};

// Perfiles oficiales: no cambiar ni "corregir" (ver lib/site-config.ts).
const SOCIAL_LINKS = [
  {
    label: "Facebook",
    href: "https://www.facebook.com/Aquatechia/",
    viewBox: "0 0 256 256",
    path: "M128,24A104,104,0,1,0,232,128,104.11,104.11,0,0,0,128,24Zm8,184V136h24a8,8,0,0,0,0-16H136V104a16,16,0,0,1,16-16h8a8,8,0,0,0,0-16h-8a32,32,0,0,0-32,32v16H96a8,8,0,0,0,0,16h24v72a8,8,0,0,0,16,0Z",
  },
  {
    label: "Instagram",
    href: "https://www.instagram.com/aquatech_ia/",
    viewBox: "0 0 256 256",
    path: "M172,36H84A48.05,48.05,0,0,0,36,84v88a48.05,48.05,0,0,0,48,48h88a48.05,48.05,0,0,0,48-48V84A48.05,48.05,0,0,0,172,36Zm32,136a32,32,0,0,1-32,32H84a32,32,0,0,1-32-32V84A32,32,0,0,1,84,52h88a32,32,0,0,1,32,32ZM128,80a48,48,0,1,0,48,48A48.05,48.05,0,0,0,128,80Zm0,80a32,32,0,1,1,32-32A32,32,0,0,1,128,160Zm60-88a8,8,0,1,1-8-8A8,8,0,0,1,188,72Z",
  },
  {
    label: "X (Twitter)",
    href: "https://x.com/Aquatech_ia",
    viewBox: "0 0 24 24",
    path: "M18.244 2.25h3.308l-7.227 8.26 8.502 11.24H16.17l-5.214-6.817L4.99 21.75H1.68l7.73-8.835L1.254 2.25H8.08l4.713 6.231zm-1.161 17.52h1.833L7.084 4.126H5.117z",
  },
  {
    label: "YouTube",
    href: "https://www.youtube.com/@AquatechIA",
    viewBox: "0 0 256 256",
    path: "M164.44,121.34l-48-32A8,8,0,0,0,104,96v64a8,8,0,0,0,12.44,6.66l48-32a8,8,0,0,0,0-13.32ZM120,145.05V111l25.58,17ZM234.33,69.52a24,24,0,0,0-14.49-16.4C185.56,39.88,131,40,128,40s-57.56-.12-91.84,13.12a24,24,0,0,0-14.49,16.4C19.08,79.5,16,97.74,16,128s3.08,48.5,5.67,58.48a24,24,0,0,0,14.49,16.41C69,215.56,120.4,216,127.34,216h1.32c6.94,0,58.37-.44,91.18-13.11a24,24,0,0,0-14.49-16.41c2.59-10,5.67-28.22,5.67-58.48S236.92,79.5,234.33,69.52Zm-15.49,113a8,8,0,0,1-4.77,5.49c-31.65,12.22-85.48,12-86,12H128c-.54,0-54.33.2-86-12a8,8,0,0,1-4.77-5.49C34.8,173.39,32,156.57,32,128s2.8-45.39,5.16-54.47A8,8,0,0,1,41.93,68c30.52-11.79,81.66-12,85.85-12h.27c.54,0,54.38-.18,86,12a8,8,0,0,1,4.77,5.49C221.2,82.61,224,99.43,224,128S221.2,173.39,218.84,182.47Z",
  },
];

const SITE_LINKS: Array<[label: string, path: string]> = [
  ["Nosotros", "/nosotros"],
  ["Blog", "/blog"],
  ["Herramientas", "/herramientas"],
  ["Autor", "/autor"],
];

const RESOURCE_LINKS: Array<[label: string, href: string]> = [
  ["Soporte", "/soporte"],
  ["FAQ", "/faq"],
  ["Guía GeoVisor", "/guia"],
];

export default function SiteFooter({ portal }: { portal: FooterPortal }) {
  const { cls, routeBase, ...cfg } = FOOTER_CONFIG[portal];
  return (
    <footer className={cls.footer}>
      <div className="mx-auto max-w-7xl px-4">
        <div className="grid grid-cols-1 gap-12 text-center md:grid-cols-3 md:text-left">
          {/* Marca */}
          <div>
            <h3 className={cls.brand}>Aquatech IA</h3>
            <p className={`mt-2 ${cls.text}`}>
              Tecnología para un futuro sostenible.
            </p>
            <div className="mt-4 flex justify-center gap-4 md:justify-start">
              {SOCIAL_LINKS.map((s) => (
                <a
                  key={s.label}
                  aria-label={s.label}
                  href={s.href}
                  target="_blank"
                  rel="noopener noreferrer"
                  className={cls.socialLink}
                >
                  <svg
                    fill="currentColor"
                    height="24"
                    viewBox={s.viewBox}
                    width="24"
                    xmlns="http://www.w3.org/2000/svg"
                  >
                    <path d={s.path} />
                  </svg>
                </a>
              ))}
            </div>
          </div>

          {/* Mapa del sitio */}
          <div>
            <h3 className={cls.heading}>Mapa del sitio</h3>
            <nav aria-label={cfg.navAria} className="mt-4 flex flex-col gap-2">
              {SITE_LINKS.map(([label, path]) => (
                <Link key={path} href={`${routeBase}${path}`} className={cls.navLink}>
                  {label}
                </Link>
              ))}
            </nav>
          </div>

          {/* Recursos */}
          <div>
            <h3 className={cls.heading}>Recursos</h3>
            <nav aria-label={cfg.resourcesAria} className="mt-4 flex flex-col gap-2">
              {RESOURCE_LINKS.map(([label, href]) => (
                <Link key={href} href={href} className={cls.navLink}>
                  {label}
                </Link>
              ))}
            </nav>
          </div>
        </div>

        {/* Línea de copyright */}
        <div className={cls.copyright}>
          <p className={cls.copyrightText}>
            © {new Date().getFullYear()} Aquatech IA. Todos los derechos
            reservados.{" "}
            <Link href={`${routeBase}/terms`} className={cls.legalLink}>
              Términos
            </Link>{" "}
            |{" "}
            <Link href={`${routeBase}/privacy`} className={cls.legalLink}>
              Privacidad
            </Link>
          </p>
        </div>
      </div>
    </footer>
  );
}
