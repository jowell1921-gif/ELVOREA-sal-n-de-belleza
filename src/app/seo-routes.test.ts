import { beforeAll, describe, expect, it, vi } from "vitest";

import { getPendingRoutes } from "@/config/routes";
import { serviceCategories } from "@/content/catalog";

import robots from "./robots";
import sitemap from "./sitemap";

// Sin base de datos en las pruebas unitarias: la web usa el contenido de partida (E-030).
vi.mock("@/modules/site/server", async () => {
  const { contentSiteData } = await import("@/modules/site/site-data");
  return { getSiteData: async () => contentSiteData() };
});

describe("sitemap.xml", () => {
  let urls: string[] = [];
  beforeAll(async () => {
    urls = (await sitemap()).map((entry) => new URL(entry.url).pathname);
  });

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

  it("incluye las páginas legales cuando los datos del titular están completos", () => {
    expect(urls).toContain("/privacidad");
  });
});

describe("robots.txt", () => {
  it("bloquea el rastreo por defecto (demo, E-008)", () => {
    expect(robots().rules).toEqual({ userAgent: "*", disallow: "/" });
  });
});
