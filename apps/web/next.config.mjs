import path from "path";
import { withSentryConfig } from "@sentry/nextjs/config";
import { fileURLToPath } from "url";
import { retiredArticleRedirects } from "./src/lib/retired-articles.mjs";
import { STATIC_CSP_SOURCE, buildContentSecurityPolicy } from "./src/lib/security/csp.mjs";

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const aquaQuizApiOrigin = (
  process.env.NEXT_PUBLIC_API_URL || "http://localhost:3001"
).replace(/\/$/, "");

/** @type {import('next').NextConfig} */
// CSP movida desde proxy.ts: aplicarla por config evita ejecutar codigo en CADA visita (CPU de Vercel).
const isDev = process.env.NODE_ENV === "development";
// SEC-006 (ADR-0017): la CSP se construye en src/lib/security/csp.mjs. Esta es la de las paginas PUBLICAS
// (con 'unsafe-inline'; el CDN las sirve prerenderizadas). /admin y /auth reciben la de nonce desde src/proxy.ts.
const contentSecurityPolicy = buildContentSecurityPolicy({ isDev });

const nextConfig = {
  // Trace files from monorepo root
  outputFileTracingRoot: path.join(__dirname, "../../"),

  // Exclude large client assets, coverage, and heavy media files from serverless functions
  outputFileTracingExcludes: {
    "*": [
      "./public/**",
      "./coverage/**",
      "**/.git/**",
      "**/coverage/**",
      "**/public/static/**",
      "**/public/images/**",
      "**/visor-cases/**",
      "**/*.gif",
      "**/*.png",
      "**/*.jpg",
      "**/*.jpeg",
      "**/*.mp3",
      "node_modules/@prisma/engines/**",
      "node_modules/prisma/**",
    ],
  },

  experimental: {
    // Disable server actions if not using them yet
    serverActions: {
      allowedOrigins: [],
    },
  },
  typescript: {
    // Set to false to enable strict TypeScript checking
    ignoreBuildErrors: false,
  },

  // Transpile packages from the monorepo
  // Note: '@ia-next/database' is intentionally NOT transpiled here because
  // it provides a runtime JS entry in packages/@ia-next/database/dist which
  // Next should import directly. Transpiling the package forces Next to
  // resolve TypeScript source which can cause module resolution errors.
  transpilePackages: ["@ia-next/ui"],

  async rewrites() {
    return {
      beforeFiles: [
        {
          source: "/api/grade-reports/:path*",
          destination: `${aquaQuizApiOrigin}/api/grade-reports/:path*`,
        },
        {
          source: "/api/aquaquiz/:path*",
          destination: `${aquaQuizApiOrigin}/api/aquaquiz/:path*`,
        },
        {
          // VIS-004: version Markdown de cada articulo. beforeFiles para que blog/[slug] no capture "x.md" como slug.
          // El handler vive en app/md/[portal]/[slug]/route.ts.
          source: "/:portal(ia|ambiental)/blog/:slug.md",
          destination: "/md/:portal/:slug",
        },
        {
          // SPEC-213 T020: el sitemap vive fuera de la ruta /sitemap.xml porque en Vercel esa ruta se servia como archivo
          // estatico del despliegue (sin regenerarse) fuera cual fuera quien la declarase. El handler esta en
          // app/seo/sitemap/route.ts; la URL publica no cambia.
          source: "/sitemap.xml",
          destination: "/seo/sitemap",
        },
      ],
    };
  },

  // Environment variables to expose to client (only non-sensitive)
  env: {
    CUSTOM_KEY: process.env.CUSTOM_KEY,
  },

  // Image configuration with security
  images: {
    remotePatterns: [
      {
        protocol: "https",
        hostname: "images.unsplash.com",
      },
      {
        protocol: "https",
        hostname: "lh3.googleusercontent.com",
      },
      {
        protocol: "https",
        hostname: "api.dicebear.com",
      },
      {
        protocol: "https",
        hostname: "cdn.jsdelivr.net",
      },
      {
        protocol: "https",
        hostname: "*.supabase.co",
      },
      {
        protocol: "https",
        hostname: "aquatechia.com",
      },
      {
        protocol: "https",
        hostname: "res.cloudinary.com",
      },
    ],
    formats: ["image/avif", "image/webp"],
    deviceSizes: [640, 750, 828, 1080, 1200, 1920, 2048, 3840],
    imageSizes: [16, 32, 48, 64, 96, 128, 256, 384],
    // 31 días (antes 60 s): una imagen optimizada ya no caduca al minuto y se vuelve a transformar (ING-V2). Contrapartida: si se
    // sustituye una imagen remota (Cloudinary) conservando su URL, se vería la anterior hasta 31 días; al cambiar una imagen,
    // darle otra URL (nuevo nombre o versión).
    minimumCacheTTL: 2678400,
    dangerouslyAllowSVG: false,
    contentDispositionType: "inline",
    contentSecurityPolicy:
      "default-src 'self'; img-src 'self' https: data:; font-src 'self' https: data:;",
  },

  // Security headers (additional to middleware)
  async headers() {
    return [
      // Herramientas personales de clase (aula-score, consulta-nota, proyectos-investigacion, ruleta-academica): se usan por enlace
      // directo y existen una vez por portal con distinto tema, asi que no deben competir en Google (2026-10-19). Siguen
      // funcionando igual y sus visitas siguen contando en las estadisticas.
      {
        source: "/:portal(ia|ambiental)/autor/herramientas/:path*",
        headers: [{ key: "X-Robots-Tag", value: "noindex, follow" }],
      },
      {
        source: "/(.*)",
        headers: [
          {
            key: "X-DNS-Prefetch-Control",
            value: "on",
          },
          {
            key: "X-Frame-Options",
            value: "DENY",
          },
          {
            key: "X-Content-Type-Options",
            value: "nosniff",
          },
          {
            // SEC-005b: "0" desactiva el filtro XSS heredado de los navegadores antiguos (obsoleto y
            // explotable); la defensa real es la CSP y el escape de salida. Recomendacion de OWASP.
            key: "X-XSS-Protection",
            value: "0",
          },
          {
            key: "Strict-Transport-Security",
            value: "max-age=63072000; includeSubDomains; preload",
          },
          {
            key: "Referrer-Policy",
            value: "strict-origin-when-cross-origin",
          },
          {
            key: "Permissions-Policy",
            value: "camera=(), microphone=(), geolocation=(), payment=(self)",
          },
        ],
      },
      {
        // CSP estatica: todas las rutas EXCEPTO /admin y /auth (ADR-0017), que la reciben con nonce desde
        // src/proxy.ts. Dos CSP en la misma respuesta se aplicarian a la vez; por eso no se solapan.
        source: STATIC_CSP_SOURCE,
        headers: [{ key: "Content-Security-Policy", value: contentSecurityPolicy }],
      },
    ];
  },

  // Performance optimizations
  compress: true,
  poweredByHeader: false,
  reactStrictMode: true,

  // Redirects for SEO
  async redirects() {
    return [
      // Articulos estaticos retirados (src/lib/retired-articles.mjs).
      ...retiredArticleRedirects(),
      // Las guias de /guia/* eran paginas delgadas (150-360 palabras) que duplicaban la herramienta: ahora su texto vive en la
      // propia pagina de la herramienta y estas URL redirigen con 301 (2026-10-19).
      {
        source: "/guia/normas-ambientales",
        destination: "/ambiental/herramientas/normas-ambientales",
        permanent: true,
      },
      {
        source: "/guia/indice-calidad-agua",
        destination: "/ambiental/herramientas/indice-calidad-agua",
        permanent: true,
      },
      {
        source: "/guia/indice-calidad-aire",
        destination: "/ambiental/herramientas/indice-calidad-aire",
        permanent: true,
      },
      {
        source: "/guia/generador-matrices",
        destination: "/ambiental/herramientas/generador-matrices",
        permanent: true,
      },
      {
        source: "/guia/como-funcionan-llm",
        destination: "/ia/herramientas/como-funcionan-llm",
        permanent: true,
      },
      {
        source: "/guia/parametros-decodificacion",
        destination: "/ia/herramientas/parametros-decodificacion",
        permanent: true,
      },
      {
        source: "/guia/filtrado-ia",
        destination: "/ia/herramientas/filtrado-ia",
        permanent: true,
      },
      {
        source: "/guia/visor-difusion",
        destination: "/ia/herramientas/visor-difusion",
        permanent: true,
      },
      {
        source: "/guia/papers-ia",
        destination: "/ia/herramientas/papers-ia",
        permanent: true,
      },
      {
        source: "/guia/modelos-tendencia",
        destination: "/ia/herramientas/modelos-tendencia",
        permanent: true,
      },
      {
        source: "/guia/ecostats",
        destination: "/ambiental/herramientas/analisis-correlaciones",
        permanent: true,
      },
      {
        source: "/index",
        destination: "/",
        permanent: true,
      },
      {
        source: "/ia/home",
        destination: "/ia",
        permanent: true,
      },
      // Las versiones por portal duplicaban la pagina comun de enlaces.
      { source: "/ia/links", destination: "/links", permanent: true },
      { source: "/ambiental/links", destination: "/links", permanent: true },
      // /ia/productos era un catalogo de productos que nunca existieron (CONT-011, 2026-11-21).
      {
        source: "/ia/productos",
        destination: "/ia/herramientas",
        permanent: true,
      },
      // /ambiental/productos tampoco tenia productos y el sitio no monetiza directamente (decision de Andres, 2026-12-19).
      {
        source: "/ambiental/productos",
        destination: "/ambiental/herramientas",
        permanent: true,
      },
      {
        source: "/ambiental/home",
        destination: "/ambiental",
        permanent: true,
      },
      // Author tools - consolidate to IA portal (301 redirects)
      {
        source: "/ambiental/autor/herramientas/genealogia-app",
        destination: "/ia/autor/herramientas/genealogia-app",
        permanent: true,
      },
      {
        source: "/ambiental/autor/herramientas/visualizador-notas",
        destination: "/ia/autor/herramientas/visualizador-notas",
        permanent: true,
      },
      // Coach Salud Personal (Integration in IA portal)
      {
        source: "/coach-salud",
        destination: "/ia/coach-salud",
        permanent: true,
      },
      {
        source: "/coach-salud/privacidad",
        destination: "/ia/coach-salud/privacidad",
        permanent: true,
      },
      {
        source: "/coach-salud/terminos",
        destination: "/ia/coach-salud/terminos",
        permanent: true,
      },
      // Las secciones de cursos estaban congeladas y no habra cursos (decision de Andres, 2026-12-19).
      { source: "/ia/cursos", destination: "/ia/herramientas", permanent: true },
      { source: "/ambiental/cursos", destination: "/ambiental/herramientas", permanent: true },
    ];
  },
};

// Sentry (OPS-001): solo se envuelve la configuración si hay DSN en el entorno de
// build. Sin DSN el build es idéntico al de antes y el SDK queda inerte.
// `tunnelRoute` manda los eventos del navegador por /monitoring (mismo origen): no
// hace falta tocar la CSP (`connect-src`) ni sufren los bloqueadores de anuncios.
const hasSentryDsn = Boolean(
  (process.env.SENTRY_DSN || process.env.NEXT_PUBLIC_SENTRY_DSN)?.trim(),
);

export default hasSentryDsn
  ? withSentryConfig(nextConfig, {
      org: process.env.SENTRY_ORG,
      project: process.env.SENTRY_PROJECT,
      authToken: process.env.SENTRY_AUTH_TOKEN,
      silent: !process.env.CI,
      telemetry: false,
      tunnelRoute: "/monitoring",
      webpack: { treeshake: { removeDebugLogging: true } },
    })
  : nextConfig;
