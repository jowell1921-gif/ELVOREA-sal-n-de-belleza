import { describe, expect, it } from "vitest";

import { imageRegistry } from "@/content/images";

import { coverScale, resolveImage, scaleSizes } from "./images";

describe("resolveImage", () => {
  it("devuelve src null si el archivo aún no existe (se mostrará el marcador)", () => {
    const image = resolveImage("hero.main", {});
    expect(image.src).toBeNull();
    expect(image.alt).toBe(imageRegistry["hero.main"].alt);
  });

  it("usa la URL real del manifiesto, con la extensión que tenga el archivo", () => {
    const image = resolveImage("team.dani-ruiz", {
      "team/team-dani-ruiz": "/images/team/team-dani-ruiz.avif",
    });
    expect(image.src).toBe("/images/team/team-dani-ruiz.avif");
  });

  it("declara todas las imágenes dentro de las carpetas previstas", () => {
    const folders = [
      "hero",
      "salon",
      "hair",
      "beauty",
      "nails",
      "team",
      "services",
      "gallery",
      "branding",
    ];
    for (const entry of Object.values(imageRegistry)) {
      expect(folders).toContain(entry.file.split("/")[0]);
      expect(entry.alt.length).toBeGreaterThan(0);
    }
  });
});

describe("tamaño pedido al optimizador cuando la foto se recorta (E-023)", () => {
  it("lee las dimensiones reales del manifiesto", () => {
    const image = resolveImage("services.manicura-pedicura", {
      "gallery/pedicura": { src: "/images/gallery/pedicura.webp", width: 3000, height: 2000 },
    });
    expect(image.source).toEqual({ width: 3000, height: 2000 });
  });

  it("una foto apaisada en un hueco vertical 4:5 se pinta 1,875 veces más ancha", () => {
    const image = resolveImage("services.manicura-pedicura", {
      "gallery/pedicura": { src: "/x.webp", width: 3000, height: 2000 },
    });
    expect(coverScale(image)).toBeCloseTo(1.875);
  });

  it("sin datos o sin recorte lateral no cambia nada", () => {
    expect(coverScale(resolveImage("hero.main", { "gallery/gallery-07": "/x.webp" }))).toBe(1);
    const vertical = resolveImage("services.estetica-facial", {
      "gallery/tratamiento-facial": { src: "/x.webp", width: 2000, height: 3000 },
    });
    expect(coverScale(vertical)).toBe(1);
  });

  it("escala solo los anchos de sizes, no las condiciones", () => {
    expect(scaleSizes("(min-width: 1024px) 30vw, (min-width: 640px) 32rem, 90vw", 1.5)).toBe(
      "(min-width: 1024px) 45vw, (min-width: 640px) 48rem, 135vw",
    );
    expect(scaleSizes("100vw", 1)).toBe("100vw");
  });
});
