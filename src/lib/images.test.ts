import { describe, expect, it } from "vitest";

import { imageRegistry } from "@/content/images";

import { resolveImage } from "./images";

describe("resolveImage", () => {
  it("devuelve src null si el archivo aún no existe (se mostrará el marcador)", () => {
    const image = resolveImage("hero.main", {});
    expect(image.src).toBeNull();
    expect(image.alt).toBe(imageRegistry["hero.main"].alt);
  });

  it("usa la URL real del manifiesto, con la extensión que tenga el archivo", () => {
    const image = resolveImage("hero.main", { "hero/hero-main": "/images/hero/hero-main.avif" });
    expect(image.src).toBe("/images/hero/hero-main.avif");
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
