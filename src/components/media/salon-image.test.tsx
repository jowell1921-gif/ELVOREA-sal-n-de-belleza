import { render, screen } from "@testing-library/react";
import { describe, expect, it } from "vitest";

import { SalonImage } from "./salon-image";

describe("SalonImage", () => {
  it("muestra un marcador accesible cuando la imagen aún no existe", () => {
    // En el repositorio no hay imágenes definitivas todavía: el manifiesto está vacío.
    render(<SalonImage imageKey="hero.main" sizes="100vw" />);
    const placeholder = screen.getByRole("img", { name: /imagen pendiente/i });
    expect(placeholder).toHaveAttribute("data-image-placeholder", "hero/hero-main");
  });

  it("fija la relación de aspecto del registro salvo que se desactive", () => {
    const { container, rerender } = render(<SalonImage imageKey="hero.main" sizes="100vw" />);
    expect((container.firstChild as HTMLElement).style.aspectRatio).toBe("1600 / 2000");

    rerender(<SalonImage imageKey="hero.main" sizes="100vw" keepAspect={false} />);
    expect((container.firstChild as HTMLElement).style.aspectRatio).toBe("");
  });
});
