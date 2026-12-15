import { describe, expect, it } from "vitest";

import { contentSiteData, siteDataFromRows, toOpeningHours, type SiteRows } from "./site-data";

const rows = (): SiteRows => ({
  settings: {
    street: "Calle Mayor, 1",
    postalCode: "28013",
    city: "Madrid",
    region: "Comunidad de Madrid",
    country: "ES",
    phone: "+34 600 000 000",
    whatsapp: "+34 600 000 001",
    email: "hola@salon.test",
    latitude: 40.4,
    longitude: -3.7,
    legalHolderName: "  ",
    legalTaxId: "B12345678",
    legalPostalAddress: null,
    legalEmail: null,
  },
  businessHours: [
    { weekday: 2, opensAt: 960, closesAt: 1200 },
    { weekday: 2, opensAt: 600, closesAt: 840 },
  ],
  categories: [
    { slug: "b", name: "B", description: "", imageKey: "salon.interior", sortOrder: 2 },
    { slug: "a", name: "A", description: "", imageKey: "salon.interior", sortOrder: 1 },
    { slug: "vacia", name: "Vacía", description: "", imageKey: "salon.interior", sortOrder: 0 },
  ],
  services: [
    {
      slug: "corte",
      categorySlug: "a",
      name: "Corte",
      description: "",
      durationMinutes: 45,
      priceCents: 3800,
      priceFrom: false,
      featured: true,
      sortOrder: 1,
      professionalSlugs: ["lucia"],
    },
    {
      slug: "sin-equipo",
      categorySlug: "b",
      name: "Sin equipo",
      description: "",
      durationMinutes: 30,
      priceCents: 1000,
      priceFrom: false,
      featured: false,
      sortOrder: 1,
      professionalSlugs: [],
    },
  ],
  professionals: [
    {
      slug: "lucia",
      name: "Lucía",
      specialty: "Color",
      bio: "",
      yearsOfExperience: 10,
      imageKey: "team.lucia-ferrer",
      sortOrder: 1,
    },
  ],
});

describe("datos de la web desde la base de datos", () => {
  it("publica solo servicios con profesional y categorías con servicios, en orden", () => {
    const data = siteDataFromRows(rows());
    expect(data.source).toBe("database");
    expect(data.services.map((service) => service.slug)).toEqual(["corte"]);
    expect(data.categories.map((category) => category.slug)).toEqual(["a"]);
  });

  it("toma contacto y datos legales de la configuración; los vacíos quedan pendientes", () => {
    const data = siteDataFromRows(rows());
    expect(data.salon.address.street).toBe("Calle Mayor, 1");
    expect(data.salon.name).toBe(contentSiteData().salon.name);
    expect(data.legal).toEqual({
      holderName: null,
      taxId: "B12345678",
      postalAddress: null,
      contactEmail: null,
    });
  });

  it("convierte el horario semanal con jornada partida", () => {
    const hours = toOpeningHours(rows().businessHours);
    expect(hours).toHaveLength(7);
    const tuesday = hours.find((entry) => entry.day === "tuesday")!;
    expect(tuesday.ranges.map((range) => [range.opens, range.closes])).toEqual([
      ["10:00", "14:00"],
      ["16:00", "20:00"],
    ]);
    expect(hours.find((entry) => entry.day === "monday")!.ranges).toEqual([]);
  });

  it("el contenido de partida sirve de respaldo completo", () => {
    const data = contentSiteData();
    expect(data.source).toBe("content");
    expect(data.categories.length).toBeGreaterThan(0);
  });
});
