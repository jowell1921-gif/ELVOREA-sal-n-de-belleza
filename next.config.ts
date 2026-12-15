import type { NextConfig } from "next";
import { withSentryConfig } from "@sentry/nextjs/config";

const isDev = process.env.NODE_ENV === "development";

/**
 * Content-Security-Policy sin nonces (mismo criterio que Lowbit Kode, D-057): las páginas siguen
 * generándose de forma estática. Las fuentes se autoalojan con next/font. Orígenes externos:
 * - OpenStreetMap: iframe del mapa de /contacto (solo con consentimiento o clic).
 * - Cloudflare Turnstile: script, iframe y conexión del anti-spam del formulario de contacto.
 * - Sentry: envío de errores desde el navegador (E-032).
 * Supabase Auth solo se usa desde el servidor: el navegador nunca se conecta a Supabase.
 * Cada integración futura debe añadir aquí únicamente su origen.
 */
const contentSecurityPolicy = [
  "default-src 'self'",
  `script-src 'self' 'unsafe-inline' https://challenges.cloudflare.com${isDev ? " 'unsafe-eval'" : ""}`,
  "style-src 'self' 'unsafe-inline'",
  "img-src 'self' data: blob:",
  "font-src 'self'",
  `connect-src 'self' https://challenges.cloudflare.com https://*.sentry.io${isDev ? " ws: wss:" : ""}`,
  "frame-src https://www.openstreetmap.org https://challenges.cloudflare.com",
  "object-src 'none'",
  "base-uri 'self'",
  "form-action 'self'",
  "frame-ancestors 'none'",
].join("; ");

const securityHeaders = [
  { key: "Content-Security-Policy", value: contentSecurityPolicy },
  { key: "X-Content-Type-Options", value: "nosniff" },
  { key: "X-Frame-Options", value: "DENY" },
  { key: "Referrer-Policy", value: "strict-origin-when-cross-origin" },
  {
    key: "Permissions-Policy",
    value: "camera=(), microphone=(), geolocation=(), payment=(), usb=(), browsing-topics=()",
  },
  { key: "Strict-Transport-Security", value: "max-age=63072000; includeSubDomains" },
];

const nextConfig: NextConfig = {
  poweredByHeader: false,
  images: {
    // AVIF primero (más ligero) y WebP como alternativa.
    formats: ["image/avif", "image/webp"],
    // 90 para las fotografías: los originales ya llegan comprimidos y una segunda compresión
    // fuerte se nota en pelo y piel. Las otras dos quedan disponibles para usos puntuales.
    qualities: [75, 85, 90],
  },
  async headers() {
    // El panel nunca se indexa ni se guarda en cachés intermedias (contiene datos personales).
    const adminHeaders = [
      { key: "X-Robots-Tag", value: "noindex, nofollow" },
      { key: "Cache-Control", value: "private, no-store" },
    ];
    return [
      { source: "/:path*", headers: securityHeaders },
      { source: "/admin", headers: adminHeaders },
      { source: "/admin/:path*", headers: adminHeaders },
    ];
  },
};

/**
 * Sentry (E-032): los mapas de código fuente solo se suben si hay credenciales (SENTRY_AUTH_TOKEN,
 * SENTRY_ORG, SENTRY_PROJECT), normalmente en Vercel. Sin ellas, la compilación funciona igual. En el
 * navegador se excluye el código de trazas y de grabación de sesiones (no se usan): menos JavaScript.
 */
export default withSentryConfig(nextConfig, {
  org: process.env.SENTRY_ORG,
  project: process.env.SENTRY_PROJECT,
  authToken: process.env.SENTRY_AUTH_TOKEN,
  silent: !process.env.CI,
  sourcemaps: { disable: !process.env.SENTRY_AUTH_TOKEN },
  telemetry: false,
  bundleSizeOptimizations: {
    excludeDebugStatements: true,
    excludeTracing: true,
    excludeReplayIframe: true,
    excludeReplayShadowDom: true,
    excludeReplayWorker: true,
  },
});
