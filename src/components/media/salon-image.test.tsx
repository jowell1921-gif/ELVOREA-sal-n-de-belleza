import { render, screen } from "@testing-library/react";
import { describe, expect, it } from "vitest";

import { resolveImage } from "@/lib/images";

import { ImageView } from "./image-view";
import { SalonImage } from "./salon-image";

describe("SalonImage", () => {
  it("muestra un marcador accesible cuando la imagen aún no existe", () => {
    // El retrato del equipo aún no se ha entregado.
    render(<SalonImage imageKey="team.lucia-ferrer" sizes="100vw" />);
    const placeholder = screen.getByRole("img", { name: /imagen pendiente/i });
    expect(placeholder).toHaveAttribute("data-image-placeholder", "team/team-lucia-ferrer");
  });

  it("fija la relación de aspecto del registro salvo que se desactive", () => {
    const { container, rerender } = render(<SalonImage imageKey="hero.main" sizes="100vw" />);
    expect((container.firstChild as HTMLElement).style.aspectRatio).toBe("1600 / 2000");

    rerender(<SalonImage imageKey="hero.main" sizes="100vw" keepAspect={false} />);
    expect((container.firstChild as HTMLElement).style.aspectRatio).toBe("");
  });
});

describe("ImageView con imagen disponible", () => {
  it("muestra la foto y respeta el punto de interés del recorte", () => {
    const image = resolveImage("services.tratamientos-capilares", {
      "services/service-tratamientos-capilares":
        "/images/services/service-tratamientos-capilares.webp",
    });
    render(<ImageView image={image} sizes="100vw" />);
    const photo = screen.getByRole("img", { name: image.alt });
    expect(photo.style.objectPosition).toBe("15% 50%");
  });
});
