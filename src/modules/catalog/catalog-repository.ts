import type { Service, ServiceCategory } from "@/content/schemas";
import { contentSiteData, type SiteData } from "@/modules/site/site-data";

/**
 * Acceso al catálogo. Los componentes nunca importan `src/content/catalog` directamente. Desde la
 * Fase 8 (E-030) las páginas pasan la instantánea de la base de datos (`await getSiteData()`); sin
 * ella se usa el contenido de partida (pruebas, juego y respaldo).
 */

export type CategoryWithServices = ServiceCategory & { services: Service[] };

export function getCategories(data: SiteData = contentSiteData()): ServiceCategory[] {
  return data.categories;
}

export function getCategoryCount(data: SiteData = contentSiteData()): number {
  return data.categories.length;
}

export function getCategoryBySlug(
  slug: string,
  data: SiteData = contentSiteData(),
): ServiceCategory | undefined {
  return data.categories.find((category) => category.slug === slug);
}

export function getServicesByCategory(
  categorySlug: string,
  data: SiteData = contentSiteData(),
): Service[] {
  return data.services.filter((service) => service.categorySlug === categorySlug);
}

/** Todas las categorías con todos sus servicios, en el orden del catálogo. */
export function getCatalog(data: SiteData = contentSiteData()): CategoryWithServices[] {
  return data.categories.map((category) => ({
    ...category,
    services: getServicesByCategory(category.slug, data),
  }));
}

/** Categorías con sus servicios destacados (solo las que tienen alguno), en el orden del catálogo. */
export function getFeaturedByCategory(data: SiteData = contentSiteData()): CategoryWithServices[] {
  return getCatalog(data)
    .map((category) => ({
      ...category,
      services: category.services.filter((service) => service.featured),
    }))
    .filter((category) => category.services.length > 0);
}

export function getServiceBySlug(
  slug: string,
  data: SiteData = contentSiteData(),
): Service | undefined {
  return data.services.find((service) => service.slug === slug);
}

export function getServicesByProfessional(
  professionalSlug: string,
  data: SiteData = contentSiteData(),
): Service[] {
  return data.services.filter((service) => service.professionalSlugs.includes(professionalSlug));
}

/** Rango de duración y precio mínimo de una categoría, para resúmenes. */
export function getCategorySummary(categorySlug: string, data: SiteData = contentSiteData()) {
  const list = getServicesByCategory(categorySlug, data);
  return {
    serviceCount: list.length,
    minPriceCents: Math.min(...list.map((service) => service.priceCents)),
  };
}
