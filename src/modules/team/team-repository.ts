import { professionals } from "@/content/team";
import type { Professional } from "@/content/schemas";

/** Acceso al equipo. Igual que el catálogo, pasará a la base de datos en la Fase 3. */
export function getProfessionals(): Professional[] {
  return professionals;
}

export function getProfessionalBySlug(slug: string): Professional | undefined {
  return professionals.find((person) => person.slug === slug);
}

/** Profesionales que realizan un servicio, en el orden del equipo. */
export function getProfessionalsBySlugs(slugs: readonly string[]): Professional[] {
  return professionals.filter((person) => slugs.includes(person.slug));
}
