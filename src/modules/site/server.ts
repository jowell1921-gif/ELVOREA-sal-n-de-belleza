import "server-only";

import { cache } from "react";

import type { PrismaClient } from "@/generated/prisma/client";
import { getPrisma } from "@/lib/server/db";
import { reportError } from "@/lib/server/observability";

import { contentSiteData, siteDataFromRows, type SiteData, type SiteRows } from "./site-data";

/** Lee de la base de datos todo lo que publica la web (solo filas activas). */
export async function readSiteRows(prisma: PrismaClient = getPrisma()): Promise<SiteRows> {
  const [settings, businessHours, categories, services, professionals] = await Promise.all([
    prisma.salonSettings.findUnique({ where: { id: 1 } }),
    prisma.businessHours.findMany({ select: { weekday: true, opensAt: true, closesAt: true } }),
    prisma.serviceCategory.findMany({
      where: { active: true },
      select: { slug: true, name: true, description: true, imageKey: true, sortOrder: true },
    }),
    prisma.service.findMany({
      where: { active: true, category: { active: true } },
      select: {
        slug: true,
        name: true,
        description: true,
        durationMinutes: true,
        priceCents: true,
        priceFrom: true,
        featured: true,
        sortOrder: true,
        category: { select: { slug: true } },
        professionals: {
          where: { professional: { active: true } },
          select: { professional: { select: { slug: true } } },
        },
      },
    }),
    prisma.professional.findMany({
      where: { active: true },
      select: {
        slug: true,
        name: true,
        specialty: true,
        bio: true,
        yearsOfExperience: true,
        imageKey: true,
        sortOrder: true,
      },
    }),
  ]);
  return {
    settings,
    businessHours,
    categories,
    services: services.map(({ category, professionals: links, ...service }) => ({
      ...service,
      categorySlug: category.slug,
      professionalSlugs: links.map((link) => link.professional.slug),
    })),
    professionals,
  };
}

/**
 * Datos de la web pública para la petición (o la generación estática) en curso, memorizados con
 * `cache`. Si la base de datos falla o todavía no tiene carta (recién creada, sin seed), se usa el
 * contenido de partida: la web comercial nunca se queda en blanco (E-030).
 */
export const getSiteData = cache(async (): Promise<SiteData> => {
  try {
    const data = siteDataFromRows(await readSiteRows());
    if (data.categories.length === 0) return contentSiteData();
    return data;
  } catch (error) {
    reportError(error, { step: "site.data" });
    return contentSiteData();
  }
});
