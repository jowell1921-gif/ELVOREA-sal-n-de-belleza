import type { Professional } from "@/content/schemas";
import { contentSiteData, type SiteData } from "@/modules/site/site-data";

/** Acceso al equipo. Igual que el catálogo: instantánea de la base de datos o contenido de partida. */
export function getProfessionals(data: SiteData = contentSiteData()): Professional[] {
  return data.professionals;
}

export function getProfessionalBySlug(
  slug: string,
  data: SiteData = contentSiteData(),
): Professional | undefined {
  return data.professionals.find((person) => person.slug === slug);
}

/** Profesionales que realizan un servicio, en el orden del equipo. */
export function getProfessionalsBySlugs(
  slugs: readonly string[],
  data: SiteData = contentSiteData(),
): Professional[] {
  return data.professionals.filter((person) => slugs.includes(person.slug));
}
