import { describe, expect, it } from "vitest";

import { openingHoursSchema, serviceSchema } from "./schemas";

const validService = {
  slug: "corte",
  categorySlug: "peluqueria",
  name: "Corte",
  description: "Corte de prueba",
  durationMinutes: 30,
  priceCents: 2000,
  priceFrom: false,
  professionalSlugs: ["ana"],
  featured: false,
};

describe("serviceSchema", () => {
  it("acepta un servicio válido", () => {
    expect(serviceSchema.safeParse(validService).success).toBe(true);
  });

  it.each([
    ["precio negativo", { priceCents: -100 }],
    ["precio decimal (no céntimos)", { priceCents: 19.5 }],
    ["duración que no es múltiplo de 5", { durationMinutes: 32 }],
    ["sin profesionales", { professionalSlugs: [] }],
    ["slug con mayúsculas", { slug: "Corte" }],
  ])("rechaza %s", (_label, override) => {
    expect(serviceSchema.safeParse({ ...validService, ...override }).success).toBe(false);
  });
});

describe("openingHoursSchema", () => {
  it("acepta jornada partida y días cerrados", () => {
    expect(
      openingHoursSchema.safeParse({
        day: "monday",
        ranges: [
          { opens: "09:00", closes: "14:00" },
          { opens: "16:00", closes: "20:00" },
        ],
      }).success,
    ).toBe(true);
    expect(openingHoursSchema.safeParse({ day: "sunday", ranges: [] }).success).toBe(true);
  });

  it("rechaza tramos que cierran antes de abrir u horas inválidas", () => {
    expect(
      openingHoursSchema.safeParse({ day: "monday", ranges: [{ opens: "20:00", closes: "10:00" }] })
        .success,
    ).toBe(false);
    expect(
      openingHoursSchema.safeParse({ day: "monday", ranges: [{ opens: "25:00", closes: "26:00" }] })
        .success,
    ).toBe(false);
  });
});
