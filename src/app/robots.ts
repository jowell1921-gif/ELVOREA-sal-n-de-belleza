import type { MetadataRoute } from "next";

import { allowIndexing, siteUrl } from "@/lib/env";

/**
 * robots.txt. Con la indexación desactivada (E-008, valor por defecto en la demo) se bloquea todo
 * el rastreo; al activarla, se publica el sitemap. El panel /admin (Fase 3+) nunca se rastrea.
 */
export default function robots(): MetadataRoute.Robots {
  if (!allowIndexing) {
    return { rules: { userAgent: "*", disallow: "/" } };
  }
  return {
    rules: { userAgent: "*", allow: "/", disallow: ["/admin", "/api/"] },
    sitemap: new URL("/sitemap.xml", siteUrl).toString(),
    host: siteUrl.origin,
  };
}
