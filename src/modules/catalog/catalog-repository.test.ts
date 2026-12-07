import { describe, expect, it } from "vitest";

import { services } from "@/content/catalog";

import {
  getCatalog,
  getCategoryBySlug,
  getFeaturedByCategory,
  getServicesByCategory,
  getServicesByProfessional,
} from "./catalog-repository";

describe("repositorio del catálogo", () => {
  it("el catálogo completo contiene todos los servicios, sin duplicados", () => {
    const all = getCatalog().flatMap((category) => category.services);
    expect(all).toHaveLength(services.length);
  });

  it("solo devuelve servicios destacados y omite categorías sin destacados", () => {
    for (const category of getFeaturedByCategory()) {
      expect(category.services.length).toBeGreaterThan(0);
      expect(category.services.every((service) => service.featured)).toBe(true);
    }
  });

  it("busca categorías por slug", () => {
    expect(getCategoryBySlug("barberia")?.name).toBe("Barbería");
    expect(getCategoryBySlug("no-existe")).toBeUndefined();
  });

  it("filtra por categoría y por profesional", () => {
    expect(getServicesByCategory("barberia").every((s) => s.categorySlug === "barberia")).toBe(
      true,
    );
    const marco = getServicesByProfessional("marco-alonso");
    expect(marco.length).toBeGreaterThan(0);
    expect(marco.every((s) => s.professionalSlugs.includes("marco-alonso"))).toBe(true);
  });
});
