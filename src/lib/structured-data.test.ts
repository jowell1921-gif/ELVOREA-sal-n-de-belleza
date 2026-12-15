import { describe, expect, it } from "vitest";

import { services } from "@/content/catalog";
import { salon } from "@/content/salon";

import { contentSiteData } from "@/modules/site/site-data";

import { buildBeautySalonJsonLd, buildBreadcrumbJsonLd, serializeJsonLd } from "./structured-data";

describe("datos estructurados", () => {
  it("describe el salón con los mismos datos que la web", () => {
    const data = buildBeautySalonJsonLd(contentSiteData());
    expect(data["@type"]).toBe("BeautySalon");
    expect(data.name).toBe(salon.name);
    expect(data.address.postalCode).toBe(salon.address.postalCode);
    // Un tramo por cada día abierto (los días cerrados no se declaran).
    const openRanges = salon.openingHours.reduce((total, day) => total + day.ranges.length, 0);
    expect(data.openingHoursSpecification).toHaveLength(openRanges);
  });

  it("incluye todos los servicios del catálogo con su precio en euros", () => {
    const offers = buildBeautySalonJsonLd(
      contentSiteData(),
    ).hasOfferCatalog.itemListElement.flatMap((category) => category.itemListElement);
    expect(offers).toHaveLength(services.length);
    expect(offers[0]?.priceCurrency).toBe("EUR");
    expect(offers[0]?.price).toMatch(/^\d+\.\d{2}$/);
  });

  it("genera migas de pan que empiezan por Inicio y con URL absolutas", () => {
    const data = buildBreadcrumbJsonLd([{ name: "Servicios", path: "/servicios" }]);
    expect(data.itemListElement.map((item) => item.name)).toEqual(["Inicio", "Servicios"]);
    expect(data.itemListElement[1]?.item).toMatch(/^https?:\/\/.+\/servicios$/);
  });

  it("escapa «<» para que ningún texto pueda cerrar la etiqueta <script>", () => {
    const serialized = serializeJsonLd({ name: "</script><script>alert(1)</script>" });
    expect(serialized).not.toContain("<");
    expect(JSON.parse(serialized)).toEqual({ name: "</script><script>alert(1)</script>" });
  });
});
