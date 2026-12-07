import { services, serviceCategories } from "@/content/catalog";
import { CLUB_DEFAULT_WINDOW_MONTHS, clubDraftBenefits, clubTiers } from "@/content/club";
import { legalEntity } from "@/content/legal";
import { salon } from "@/content/salon";
import type { OpeningHours, Weekday } from "@/content/schemas";
import { professionals } from "@/content/team";

/**
 * Convierte el contenido de `src/content/` en las filas iniciales de la base de datos. Es la única
 * traducción entre ambos (E-011): el seed no repite ningún dato. Función pura: se prueba sin base
 * de datos.
 */

/** Día ISO: 1 = lunes … 7 = domingo (convención de la base de datos). */
export const ISO_WEEKDAY: Record<Weekday, number> = {
  monday: 1,
  tuesday: 2,
  wednesday: 3,
  thursday: 4,
  friday: 5,
  saturday: 6,
  sunday: 7,
};

/** «HH:MM» → minutos desde medianoche. */
export function toMinutes(time: string): number {
  const [hours, minutes] = time.split(":").map(Number);
  if (hours === undefined || minutes === undefined || Number.isNaN(hours + minutes)) {
    throw new Error(`Hora no válida: ${time}`);
  }
  return hours * 60 + minutes;
}

export type WeeklyRange = { weekday: number; startsAt: number; endsAt: number };

/** Tramos semanales del horario comercial, en minutos. */
export function toWeeklyRanges(openingHours: readonly OpeningHours[]): WeeklyRange[] {
  return openingHours.flatMap((day) =>
    day.ranges.map((range) => ({
      weekday: ISO_WEEKDAY[day.day],
      startsAt: toMinutes(range.opens),
      endsAt: toMinutes(range.closes),
    })),
  );
}

export function buildSeedData() {
  const businessHours = toWeeklyRanges(salon.openingHours);

  return {
    settings: {
      name: salon.name,
      timezone: salon.timezone,
      street: salon.address.street,
      postalCode: salon.address.postalCode,
      city: salon.address.city,
      region: salon.address.region,
      country: salon.address.country,
      phone: salon.phoneDisplay,
      whatsapp: salon.whatsappDisplay,
      email: salon.email,
      latitude: salon.geo.latitude,
      longitude: salon.geo.longitude,
      legalHolderName: legalEntity.holderName,
      legalTaxId: legalEntity.taxId,
      legalPostalAddress: legalEntity.postalAddress,
      legalEmail: legalEntity.contactEmail,
    },
    businessHours,
    categories: serviceCategories.map((category, index) => ({
      slug: category.slug,
      name: category.name,
      description: category.description,
      imageKey: category.imageKey,
      sortOrder: index,
    })),
    services: services.map((service, index) => ({
      slug: service.slug,
      categorySlug: service.categorySlug,
      name: service.name,
      description: service.description,
      durationMinutes: service.durationMinutes,
      priceCents: service.priceCents,
      priceFrom: service.priceFrom,
      featured: service.featured,
      sortOrder: index,
      professionalSlugs: service.professionalSlugs,
    })),
    professionals: professionals.map((professional, index) => ({
      slug: professional.slug,
      name: professional.name,
      specialty: professional.specialty,
      bio: professional.bio,
      yearsOfExperience: professional.yearsOfExperience,
      imageKey: professional.imageKey,
      sortOrder: index,
    })),
    /**
     * Horario inicial de cada profesional = horario comercial completo (dato de demostración). Solo
     * se aplica a quien aún no tiene horario: no pisa los cambios hechos desde el panel.
     */
    defaultSchedule: businessHours,
    /**
     * Beauty Club (E-019): se crea solo si no existe. Los beneficios entran en borrador y solo si
     * el programa aún no tiene ninguno: el seed nunca pisa lo editado en el panel.
     */
    club: {
      windowMonths: CLUB_DEFAULT_WINDOW_MONTHS,
      tiers: clubTiers.map((tier, index) => ({ ...tier, sortOrder: index })),
      benefits: clubDraftBenefits.map((benefit, index) => ({
        ...benefit,
        status: "DRAFT" as const,
        sortOrder: index,
      })),
    },
  };
}

export type SeedData = ReturnType<typeof buildSeedData>;
