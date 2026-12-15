import type { MetadataRoute } from "next";

import { getReadyRoutes, serviceCategoryHref } from "@/config/routes";
import { isLegalEntityComplete } from "@/content/legal";
import { siteUrl } from "@/lib/env";
import { getCategories } from "@/modules/catalog/catalog-repository";
import { getSiteData } from "@/modules/site/server";

const LEGAL_PATHS = new Set(["/privacidad", "/cookies", "/aviso-legal"]);

/**
 * Sitemap: solo páginas construidas e indexables. Las secciones «en preparación» y las legales con
 * datos pendientes quedan fuera (no se indexan).
 */
export const revalidate = 3600;

export default async function sitemap(): Promise<MetadataRoute.Sitemap> {
  const data = await getSiteData();
  const url = (path: string) => new URL(path, siteUrl).toString();
  const legalReady = isLegalEntityComplete(data.legal);

  const sectionPaths = getReadyRoutes()
    .map((route) => route.href)
    // La portada ya va primero, con prioridad máxima.
    .filter((href) => href !== "/")
    .filter((href) => legalReady || !LEGAL_PATHS.has(href));

  return [
    { url: url("/"), changeFrequency: "monthly", priority: 1 },
    ...sectionPaths.map((path) => ({
      url: url(path),
      changeFrequency: "monthly" as const,
      priority: LEGAL_PATHS.has(path) ? 0.2 : 0.8,
    })),
    ...getCategories(data).map((category) => ({
      url: url(serviceCategoryHref(category.slug)),
      changeFrequency: "monthly" as const,
      priority: 0.7,
    })),
  ];
}
