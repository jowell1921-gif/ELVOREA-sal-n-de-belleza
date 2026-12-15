import { services as contentServices, serviceCategories } from "@/content/catalog";
import { legalEntity as contentLegal, type LegalEntity } from "@/content/legal";
import { salon as contentSalon } from "@/content/salon";
import type {
  OpeningHours,
  Professional,
  Salon,
  Service,
  ServiceCategory,
  Weekday,
} from "@/content/schemas";
import { professionals as contentProfessionals } from "@/content/team";

/**
 * Instantánea de lo que muestra la web pública: salón (contacto y horario), carta y equipo
 * (Fase 8, E-030). Desde la Fase 8 se lee de la base de datos, editable desde el panel; el
 * contenido de `src/content/` queda como datos de partida y como respaldo si la base de datos no
 * responde. Funciones puras: se prueban sin base de datos.
 */
export interface SiteData {
  salon: Salon;
  categories: ServiceCategory[];
  services: Service[];
  professionals: Professional[];
  /** Datos del titular para los textos legales (pendientes = null). */
  legal: LegalEntity;
  /** `database`: datos del panel; `content`: respaldo con el contenido de partida. */
  source: "database" | "content";
}

/** Contenido de partida (seed y respaldo). */
export function contentSiteData(): SiteData {
  return {
    salon: contentSalon,
    categories: serviceCategories,
    services: contentServices,
    professionals: contentProfessionals,
    legal: contentLegal,
    source: "content",
  };
}

const WEEKDAYS: Weekday[] = [
  "monday",
  "tuesday",
  "wednesday",
  "thursday",
  "friday",
  "saturday",
  "sunday",
];

/** Minutos desde medianoche → «HH:MM». */
function toTime(minutes: number): string {
  const hours = Math.floor(minutes / 60);
  return `${String(hours).padStart(2, "0")}:${String(minutes % 60).padStart(2, "0")}`;
}

/** Filas de la base de datos que necesita la web pública. */
export interface SiteRows {
  settings: {
    street: string;
    postalCode: string;
    city: string;
    region: string;
    country: string;
    phone: string;
    whatsapp: string;
    email: string;
    latitude: number;
    longitude: number;
    legalHolderName: string | null;
    legalTaxId: string | null;
    legalPostalAddress: string | null;
    legalEmail: string | null;
  } | null;
  businessHours: { weekday: number; opensAt: number; closesAt: number }[];
  categories: {
    slug: string;
    name: string;
    description: string;
    imageKey: string;
    sortOrder: number;
  }[];
  services: {
    slug: string;
    categorySlug: string;
    name: string;
    description: string;
    durationMinutes: number;
    priceCents: number;
    priceFrom: boolean;
    featured: boolean;
    sortOrder: number;
    professionalSlugs: string[];
  }[];
  professionals: {
    slug: string;
    name: string;
    specialty: string;
    bio: string;
    yearsOfExperience: number;
    imageKey: string;
    sortOrder: number;
  }[];
}

/** Horario semanal (días ISO 1–7, minutos) → formato de la web, de lunes a domingo. */
export function toOpeningHours(rows: SiteRows["businessHours"]): OpeningHours[] {
  return WEEKDAYS.map((day, index) => ({
    day,
    ranges: rows
      .filter((row) => row.weekday === index + 1)
      .sort((a, b) => a.opensAt - b.opensAt)
      .map((row) => ({ opens: toTime(row.opensAt), closes: toTime(row.closesAt) })),
  }));
}

const bySortOrder = <T extends { sortOrder: number; name: string }>(a: T, b: T) =>
  a.sortOrder - b.sortOrder || a.name.localeCompare(b.name, "es");

/**
 * Traduce las filas (solo activas, ya filtradas por la consulta) a la instantánea pública. Reglas:
 * - Un servicio solo se publica si tiene al menos un profesional activo (si no, no se podría reservar).
 * - Una categoría solo se publica si tiene algún servicio publicado.
 * - Nombre, descripción y rango de precios del salón son de marca: siguen en `src/content/salon`.
 */
export function siteDataFromRows(rows: SiteRows): SiteData {
  const professionals = [...rows.professionals].sort(bySortOrder).map((row) => ({
    slug: row.slug,
    name: row.name,
    specialty: row.specialty,
    bio: row.bio,
    yearsOfExperience: row.yearsOfExperience,
    imageKey: row.imageKey,
  }));
  const activeProfessionals = new Set(professionals.map((person) => person.slug));

  const services = [...rows.services]
    .sort(bySortOrder)
    .map((row) => ({
      slug: row.slug,
      categorySlug: row.categorySlug,
      name: row.name,
      description: row.description,
      durationMinutes: row.durationMinutes,
      priceCents: row.priceCents,
      priceFrom: row.priceFrom,
      featured: row.featured,
      professionalSlugs: row.professionalSlugs.filter((slug) => activeProfessionals.has(slug)),
    }))
    .filter((service) => service.professionalSlugs.length > 0);

  const categories = [...rows.categories]
    .sort(bySortOrder)
    .filter((category) => services.some((service) => service.categorySlug === category.slug))
    .map(({ slug, name, description, imageKey }) => ({ slug, name, description, imageKey }));

  const settings = rows.settings;
  const salon: Salon = settings
    ? {
        ...contentSalon,
        address: {
          street: settings.street,
          postalCode: settings.postalCode,
          city: settings.city,
          region: settings.region,
          country: settings.country,
        },
        phoneDisplay: settings.phone,
        whatsappDisplay: settings.whatsapp,
        email: settings.email,
        geo: { latitude: settings.latitude, longitude: settings.longitude },
        openingHours: toOpeningHours(rows.businessHours),
      }
    : contentSalon;

  const filled = (value: string | null | undefined) => (value?.trim() ? value.trim() : null);
  const legal: LegalEntity = settings
    ? {
        holderName: filled(settings.legalHolderName),
        taxId: filled(settings.legalTaxId),
        postalAddress: filled(settings.legalPostalAddress),
        contactEmail: filled(settings.legalEmail),
      }
    : contentLegal;

  return { salon, categories, services, professionals, legal, source: "database" };
}
