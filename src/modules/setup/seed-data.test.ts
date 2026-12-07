import { describe, expect, it } from "vitest";

import { services } from "@/content/catalog";
import { salon } from "@/content/salon";

import { buildSeedData, toMinutes, toWeeklyRanges } from "./seed-data";

describe("datos iniciales de la base de datos", () => {
  it("convierte horas y días al formato de la base de datos", () => {
    expect(toMinutes("09:30")).toBe(570);
    expect(
      toWeeklyRanges([{ day: "sunday", ranges: [{ opens: "10:00", closes: "14:00" }] }]),
    ).toEqual([{ weekday: 7, startsAt: 600, endsAt: 840 }]);
  });

  it("los días cerrados no generan tramos", () => {
    const openDays = salon.openingHours.filter((day) => day.ranges.length > 0).length;
    expect(new Set(buildSeedData().businessHours.map((range) => range.weekday)).size).toBe(
      openDays,
    );
  });

  it("refleja el catálogo completo sin duplicar datos", () => {
    const data = buildSeedData();
    expect(data.services).toHaveLength(services.length);
    expect(data.settings.legalTaxId).toBeNull();
    const categorySlugs = new Set(data.categories.map((category) => category.slug));
    expect(data.services.every((service) => categorySlugs.has(service.categorySlug))).toBe(true);
  });
});
