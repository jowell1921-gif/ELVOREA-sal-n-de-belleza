import { getCategories, getCatalog } from "@/modules/catalog/catalog-repository";
import { getProfessionals } from "@/modules/team/team-repository";

import type { CatalogIndex } from "./booking-wizard-state";

/**
 * Lo que el asistente necesita mostrar, en datos planos (se envía del servidor al navegador).
 * Los precios y duraciones son solo informativos: al reservar, el servidor usa los de la base de
 * datos (sembrada desde el mismo contenido, E-011).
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

export function buildBookingCatalog(): BookingCatalog {
  return {
    categories: getCategories().map(({ slug, name, description }) => ({ slug, name, description })),
    services: getCatalog().flatMap((category) =>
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
    professionals: getProfessionals().map(({ slug, name, specialty }) => ({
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
