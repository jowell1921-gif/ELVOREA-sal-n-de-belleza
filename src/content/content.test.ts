import { describe, expect, it } from "vitest";

import { serviceCategories, services } from "./catalog";
import { isImageKey } from "./images";
import { salon } from "./salon";
import { professionals } from "./team";
import { testimonials } from "./testimonials";

/**
 * Integridad del contenido centralizado: las referencias cruzadas (categoría, profesional,
 * imagen, servicio) deben existir. Un error aquí rompería páginas o reservas en silencio.
 */
const unique = (values: string[]) => new Set(values).size === values.length;

describe("contenido del salón", () => {
  it("se identifica como demostración", () => {
    expect(salon.isDemo).toBe(true);
    // Dominio reservado para ejemplos: nunca un correo real.
    expect(salon.email.endsWith(".example")).toBe(true);
  });

  it("define los siete días de la semana sin repetir", () => {
    expect(unique(salon.openingHours.map((entry) => entry.day))).toBe(true);
  });

  it("usa slugs únicos", () => {
    expect(unique(serviceCategories.map((category) => category.slug))).toBe(true);
    expect(unique(services.map((service) => service.slug))).toBe(true);
    expect(unique(professionals.map((person) => person.slug))).toBe(true);
  });

  it("incluye las ocho categorías del catálogo, todas con algún servicio", () => {
    // Nueve en origen; «Barbería» se fusionó con Peluquería masculina (E-026).
    expect(serviceCategories).toHaveLength(8);
    for (const category of serviceCategories) {
      expect(services.some((service) => service.categorySlug === category.slug)).toBe(true);
    }
  });

  it("solo referencia categorías y profesionales existentes", () => {
    const categorySlugs = new Set(serviceCategories.map((category) => category.slug));
    const professionalSlugs = new Set(professionals.map((person) => person.slug));
    for (const service of services) {
      expect(categorySlugs.has(service.categorySlug), service.slug).toBe(true);
      for (const slug of service.professionalSlugs) {
        expect(professionalSlugs.has(slug), `${service.slug} → ${slug}`).toBe(true);
      }
    }
  });

  it("asigna al menos un servicio a cada profesional", () => {
    for (const person of professionals) {
      expect(services.some((service) => service.professionalSlugs.includes(person.slug))).toBe(
        true,
      );
    }
  });

  it("solo usa claves de imagen registradas", () => {
    const keys = [
      ...serviceCategories.map((category) => category.imageKey),
      ...professionals.map((person) => person.imageKey),
    ];
    for (const key of keys) expect(isImageKey(key), key).toBe(true);
  });

  it("vincula cada opinión a un servicio existente", () => {
    for (const testimonial of testimonials) {
      expect(services.some((service) => service.slug === testimonial.serviceSlug)).toBe(true);
    }
  });
});
