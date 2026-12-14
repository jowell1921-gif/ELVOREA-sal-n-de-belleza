import { describe, expect, it } from "vitest";

import { findRouteBySegment, getPendingRoutes, mainNavigation, routes } from "./routes";

describe("rutas", () => {
  it("no repite URL", () => {
    const hrefs = Object.values(routes).map((route) => route.href);
    expect(new Set(hrefs).size).toBe(hrefs.length);
  });

  it("usa URLs de un solo segmento (las sirve la página «en preparación»)", () => {
    for (const route of getPendingRoutes()) {
      expect(route.href).toMatch(/^\/[a-z-]+$/);
    }
  });

  it("encuentra una ruta por su segmento", () => {
    expect(findRouteBySegment("servicios")?.label).toBe("Servicios");
    expect(findRouteBySegment("no-existe")).toBeUndefined();
  });

  it("la navegación principal no incluye la reserva (va como botón)", () => {
    expect(mainNavigation).not.toContain("booking");
  });

  it("la navegación principal empieza por «Inicio»", () => {
    expect(routes[mainNavigation[0]!]).toMatchObject({ href: "/", label: "Inicio" });
  });
});
