import { describe, expect, it } from "vitest";
import { legalEntity } from "@/content/legal";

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
    expect(data.settings.legalTaxId).toBe(legalEntity.taxId);
    const categorySlugs = new Set(data.categories.map((category) => category.slug));
    expect(data.services.every((service) => categorySlugs.has(service.categorySlug))).toBe(true);
  });
});

describe("datos de partida del Beauty Club (E-019)", () => {
  it("umbrales 1, 4 y 8 en orden y todos los beneficios en borrador", () => {
    const { club } = buildSeedData();
    expect(club.tiers.map((tier) => [tier.code, tier.minVisits])).toEqual([
      ["ESSENTIAL", 1],
      ["PREMIUM", 4],
      ["VIP", 8],
    ]);
    expect(club.windowMonths).toBe(12);
    expect(club.benefits.every((benefit) => benefit.status === "DRAFT")).toBe(true);
    expect(new Set(club.benefits.map((benefit) => benefit.tierCode))).toEqual(
      new Set(["ESSENTIAL", "PREMIUM", "VIP"]),
    );
  });
});
