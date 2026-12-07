import { describe, expect, it } from "vitest";

import { getPendingRoutes } from "@/config/routes";
import { serviceCategories } from "@/content/catalog";

import robots from "./robots";
import sitemap from "./sitemap";

describe("sitemap.xml", () => {
  const urls = sitemap().map((entry) => new URL(entry.url).pathname);

  it("incluye la home, las secciones construidas y cada categoría de servicios", () => {
    expect(urls).toContain("/");
    expect(urls).toContain("/servicios");
    for (const category of serviceCategories) {
      expect(urls).toContain(`/servicios/${category.slug}`);
    }
  });

  it("excluye las secciones en preparación", () => {
    for (const route of getPendingRoutes()) expect(urls).not.toContain(route.href);
  });

  it("excluye las páginas legales mientras falten datos del titular", () => {
    expect(urls).not.toContain("/privacidad");
  });
});

describe("robots.txt", () => {
  it("bloquea el rastreo por defecto (demo, E-008)", () => {
    expect(robots().rules).toEqual({ userAgent: "*", disallow: "/" });
  });
});
