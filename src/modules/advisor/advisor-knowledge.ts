import { bookingHref, routes, serviceCategoryHref } from "@/config/routes";
import { formatDuration, formatOpeningRanges, formatPrice, weekdayNames } from "@/lib/format";
import { getCatalog } from "@/modules/catalog/catalog-repository";
import { contentSiteData, type SiteData } from "@/modules/site/site-data";

/**
 * Lo que el Beauty Advisor sabe del salón (E-029). Se construye desde las mismas fuentes que la web
 * (carta, horario y Beauty Club), así el asistente no puede contradecir a las páginas ni inventar
 * precios, horarios o ventajas: si no está aquí, no lo sabe.
 */

export interface KnowledgeService {
  slug: string;
  name: string;
  description: string;
  price: string;
  duration: string;
  bookingHref: string;
}

export interface KnowledgeCategory {
  slug: string;
  name: string;
  description: string;
  href: string;
  services: KnowledgeService[];
}

export interface KnowledgeClubTier {
  name: string;
  minVisits: number;
  description: string;
  /** Solo ventajas aprobadas por el salón (las de borrador no se publican, E-019 D4). */
  benefits: string[];
}

export interface AdvisorKnowledge {
  salonName: string;
  city: string;
  isDemo: boolean;
  address: string;
  hours: { day: string; text: string }[];
  categories: KnowledgeCategory[];
  /** null si el programa no está activo o no se ha podido leer. */
  club: { windowMonths: number; tiers: KnowledgeClubTier[] } | null;
}

/** Programa del club tal como lo publica la web (niveles y ventajas aprobadas). */
export interface PublicClubProgram {
  windowMonths: number;
  tiers: {
    name: string;
    minVisits: number;
    description: string;
    benefits: { title: string; description: string }[];
  }[];
}

export function buildKnowledge(
  club: PublicClubProgram | null,
  data: SiteData = contentSiteData(),
): AdvisorKnowledge {
  const { salon } = data;
  const { street, postalCode, city } = salon.address;
  return {
    salonName: salon.name,
    city,
    isDemo: salon.isDemo,
    address: `${street}, ${postalCode} ${city}`,
    hours: salon.openingHours.map((entry) => ({
      day: weekdayNames[entry.day],
      text: formatOpeningRanges(entry),
    })),
    categories: getCatalog(data).map((category) => ({
      slug: category.slug,
      name: category.name,
      description: category.description,
      href: serviceCategoryHref(category.slug),
      services: category.services.map((service) => ({
        slug: service.slug,
        name: service.name,
        description: service.description,
        price: formatPrice(service.priceCents, service.priceFrom),
        duration: formatDuration(service.durationMinutes),
        bookingHref: bookingHref({ service: service.slug }),
      })),
    })),
    club: club
      ? {
          windowMonths: club.windowMonths,
          tiers: club.tiers.map((tier) => ({
            name: tier.name,
            minVisits: tier.minVisits,
            description: tier.description,
            benefits: tier.benefits.map((benefit) => `${benefit.title}: ${benefit.description}`),
          })),
        }
      : null,
  };
}

/** Todos los servicios de la carta, en el orden de la web. */
export function allServices(knowledge: AdvisorKnowledge): KnowledgeService[] {
  return knowledge.categories.flatMap((category) => category.services);
}

/** Texto del contexto que recibe el modelo (solo datos públicos de la web). */
export function knowledgeToPrompt(knowledge: AdvisorKnowledge): string {
  const lines: string[] = [];
  lines.push(`Salón: ${knowledge.salonName}, salón de belleza unisex en ${knowledge.city}.`);
  if (knowledge.isDemo) {
    lines.push(
      "IMPORTANTE: es un PROYECTO DE DEMOSTRACIÓN. Precios, dirección, teléfonos y opiniones son ficticios y no se presta ningún servicio real. Si te preguntan por la dirección, el teléfono o si el salón existe, dilo con claridad.",
    );
  }
  lines.push(`Dirección (ficticia): ${knowledge.address}. Más datos en ${routes.contact.href}.`);
  lines.push(
    `Horario: ${knowledge.hours.map((entry) => `${entry.day} ${entry.text}`).join("; ")}.`,
  );
  lines.push(
    `Reservas: en la web, en ${routes.booking.href} (eliges servicio, profesional, día y hora; la disponibilidad real solo se ve ahí). Se confirma con un código enviado al correo.`,
  );
  lines.push("", "CARTA DE SERVICIOS (precios ficticios de demostración):");
  for (const category of knowledge.categories) {
    lines.push(`## ${category.name}: ${category.description}`);
    for (const service of category.services) {
      lines.push(
        `- ${service.name} — ${service.price}, ${service.duration}. ${service.description} (reservar: ${service.bookingHref})`,
      );
    }
  }
  lines.push("", "BEAUTY CLUB:");
  if (knowledge.club) {
    lines.push(
      `Programa de fidelización por niveles, sin puntos ni cuotas: el nivel depende de las visitas completadas en los últimos ${knowledge.club.windowMonths} meses. Unirse es gratis desde «Mi cuenta». Más información en ${routes.club.href}.`,
    );
    for (const tier of knowledge.club.tiers) {
      lines.push(
        `- ${tier.name} (desde ${tier.minVisits} ${tier.minVisits === 1 ? "visita" : "visitas"}): ${tier.description}`,
      );
      for (const benefit of tier.benefits) lines.push(`  · Ventaja aprobada: ${benefit}`);
    }
    lines.push(
      "No hay descuentos ni ventajas concretas aparte de las listadas como «Ventaja aprobada».",
    );
  } else {
    lines.push(`Ahora mismo no hay datos del programa disponibles: remite a ${routes.club.href}.`);
  }
  return lines.join("\n");
}
