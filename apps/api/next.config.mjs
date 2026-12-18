// Cabeceras de seguridad de la API (A5, plan de cierre 2026). apps/api solo responde JSON: no se incrusta, no ejecuta
// nada y no necesita cámara, micrófono ni ubicación. Los permisos entre orígenes (CORS) se deciden en cada ruta, no aquí.
export const apiSecurityHeaders = [
  { key: "X-Content-Type-Options", value: "nosniff" },
  { key: "X-Frame-Options", value: "DENY" },
  { key: "Referrer-Policy", value: "no-referrer" },
  { key: "Strict-Transport-Security", value: "max-age=63072000; includeSubDomains; preload" },
  { key: "Permissions-Policy", value: "camera=(), microphone=(), geolocation=(), payment=()" },
  { key: "Content-Security-Policy", value: "default-src 'none'; frame-ancestors 'none'; base-uri 'none'; form-action 'none'" },
  { key: "X-XSS-Protection", value: "0" },
];

/** @type {import('next').NextConfig} */
const nextConfig = {
  // No anunciar el framework en la cabecera X-Powered-By.
  poweredByHeader: false,

  typescript: {
    ignoreBuildErrors: false,
  },

  // Turbopack is default in Next.js 16, set empty config to silence warning
  turbopack: {},

  // Transpile packages from the monorepo
  transpilePackages: ["@ia-next/database"],

  async headers() {
    return [{ source: "/:path*", headers: apiSecurityHeaders }];
  },

  // Only needed for API routes
  async rewrites() {
    return [
      {
        source: "/health",
        destination: "/api/health",
      },
    ];
  },
};

export default nextConfig;
