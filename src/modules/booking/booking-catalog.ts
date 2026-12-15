import { getCategories, getCatalog } from "@/modules/catalog/catalog-repository";
import type { SiteData } from "@/modules/site/site-data";
import { getProfessionals } from "@/modules/team/team-repository";

import type { CatalogIndex } from "./booking-wizard-state";

/**
 * Lo que el asistente necesita mostrar, en datos planos (se envía del servidor al navegador).
 * Los precios y duraciones son solo informativos: al reservar, el servidor vuelve a leer los de la
 * base de datos (E-030).
 */
export interface BookingCatalog {
  categories: { slug: string; name: string; description: string }[];
  services: {
    slug: string;
    categorySlug: string;
    name: string;
    description: string;
    durationMinutes: number;
    priceCents: number;
    priceFrom: boolean;
    professionalSlugs: string[];
  }[];
  professionals: { slug: string; name: string; specialty: string }[];
}

export function buildBookingCatalog(data: SiteData): BookingCatalog {
  return {
    categories: getCategories(data).map(({ slug, name, description }) => ({
      slug,
      name,
      description,
    })),
    services: getCatalog(data).flatMap((category) =>
      category.services.map((service) => ({
        slug: service.slug,
        categorySlug: service.categorySlug,
        name: service.name,
        description: service.description,
        durationMinutes: service.durationMinutes,
        priceCents: service.priceCents,
        priceFrom: service.priceFrom,
        professionalSlugs: [...service.professionalSlugs],
      })),
    ),
    professionals: getProfessionals(data).map(({ slug, name, specialty }) => ({
      slug,
      name,
      specialty,
    })),
  };
}

export function catalogIndex(catalog: BookingCatalog): CatalogIndex {
  return {
    categoryOfService: (slug) => catalog.services.find((s) => s.slug === slug)?.categorySlug,
    professionalsOfService: (slug) =>
      catalog.services.find((s) => s.slug === slug)?.professionalSlugs ?? [],
  };
}
