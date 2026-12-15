import { serviceCategoryHref } from "@/config/routes";
import type { Weekday } from "@/content/schemas";
import { siteUrl } from "@/lib/env";
import { getCatalog } from "@/modules/catalog/catalog-repository";
import type { SiteData } from "@/modules/site/site-data";

/**
 * Datos estructurados Schema.org (JSON-LD). Se generan a partir de las mismas fuentes que la web,
 * así nunca contradicen lo que se ve en pantalla.
 */

const schemaDays: Record<Weekday, string> = {
  monday: "https://schema.org/Monday",
  tuesday: "https://schema.org/Tuesday",
  wednesday: "https://schema.org/Wednesday",
  thursday: "https://schema.org/Thursday",
  friday: "https://schema.org/Friday",
  saturday: "https://schema.org/Saturday",
  sunday: "https://schema.org/Sunday",
};

const absoluteUrl = (path: string) => new URL(path, siteUrl).toString();

/** Salón de belleza (BeautySalon, subtipo de LocalBusiness) con horario y carta de servicios. */
export function buildBeautySalonJsonLd(data: SiteData) {
  const { salon } = data;
  return {
    "@context": "https://schema.org",
    "@type": "BeautySalon",
    "@id": absoluteUrl("/#salon"),
    name: salon.name,
    description: salon.description,
    url: absoluteUrl("/"),
    telephone: salon.phoneDisplay,
    email: salon.email,
    priceRange: salon.priceRange,
    address: {
      "@type": "PostalAddress",
      streetAddress: salon.address.street,
      postalCode: salon.address.postalCode,
      addressLocality: salon.address.city,
      addressRegion: salon.address.region,
      addressCountry: "ES",
    },
    geo: {
      "@type": "GeoCoordinates",
      latitude: salon.geo.latitude,
      longitude: salon.geo.longitude,
    },
    openingHoursSpecification: salon.openingHours.flatMap((entry) =>
      entry.ranges.map((range) => ({
        "@type": "OpeningHoursSpecification",
        dayOfWeek: schemaDays[entry.day],
        opens: range.opens,
        closes: range.closes,
      })),
    ),
    hasOfferCatalog: {
      "@type": "OfferCatalog",
      name: "Servicios",
      itemListElement: getCatalog(data).map((category) => ({
        "@type": "OfferCatalog",
        name: category.name,
        url: absoluteUrl(serviceCategoryHref(category.slug)),
        itemListElement: category.services.map((service) => ({
          "@type": "Offer",
          price: (service.priceCents / 100).toFixed(2),
          priceCurrency: "EUR",
          itemOffered: { "@type": "Service", name: service.name, description: service.description },
        })),
      })),
    },
  };
}

export type BreadcrumbItem = { name: string; path: `/${string}` };

export function buildBreadcrumbJsonLd(items: BreadcrumbItem[]) {
  return {
    "@context": "https://schema.org",
    "@type": "BreadcrumbList",
    itemListElement: [{ name: "Inicio", path: "/" as const }, ...items].map((item, index) => ({
      "@type": "ListItem",
      position: index + 1,
      name: item.name,
      item: absoluteUrl(item.path),
    })),
  };
}

/**
 * Serializa JSON-LD para insertarlo en un <script> sin riesgo de XSS: «<» se escapa para que ningún
 * texto pueda cerrar la etiqueta (p. ej. «</script>»).
 */
export function serializeJsonLd(data: unknown): string {
  return JSON.stringify(data).replace(/</g, "\\u003c");
}
