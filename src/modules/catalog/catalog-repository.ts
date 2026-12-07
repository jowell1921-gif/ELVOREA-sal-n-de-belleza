import { serviceCategories, services } from "@/content/catalog";
import type { Service, ServiceCategory } from "@/content/schemas";

/**
 * Acceso al catálogo. Los componentes nunca importan `src/content/catalog` directamente: en la
 * Fase 3 este repositorio pasará a leer de la base de datos sin que cambie ningún componente.
 */

export type CategoryWithServices = ServiceCategory & { services: Service[] };

export function getCategories(): ServiceCategory[] {
  return serviceCategories;
}

export function getCategoryCount(): number {
  return serviceCategories.length;
}

export function getCategoryBySlug(slug: string): ServiceCategory | undefined {
  return serviceCategories.find((category) => category.slug === slug);
}

export function getServicesByCategory(categorySlug: string): Service[] {
  return services.filter((service) => service.categorySlug === categorySlug);
}

/** Todas las categorías con todos sus servicios, en el orden del catálogo. */
export function getCatalog(): CategoryWithServices[] {
  return serviceCategories.map((category) => ({
    ...category,
    services: getServicesByCategory(category.slug),
  }));
}

/** Categorías con sus servicios destacados (solo las que tienen alguno), en el orden del catálogo. */
export function getFeaturedByCategory(): CategoryWithServices[] {
  return getCatalog()
    .map((category) => ({
      ...category,
      services: category.services.filter((service) => service.featured),
    }))
    .filter((category) => category.services.length > 0);
}

export function getServiceBySlug(slug: string): Service | undefined {
  return services.find((service) => service.slug === slug);
}

export function getServicesByProfessional(professionalSlug: string): Service[] {
  return services.filter((service) => service.professionalSlugs.includes(professionalSlug));
}

/** Rango de duración y precio mínimo de una categoría, para resúmenes. */
export function getCategorySummary(categorySlug: string) {
  const list = getServicesByCategory(categorySlug);
  return {
    serviceCount: list.length,
    minPriceCents: Math.min(...list.map((service) => service.priceCents)),
  };
}
