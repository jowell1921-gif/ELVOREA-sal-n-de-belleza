import { describe, expect, it } from "vitest";

import { formatDuration, formatOpeningRanges, formatPrice } from "./format";

// Intl usa espacios de no separación entre la cifra y «€»: se normalizan para comparar.
const normalize = (value: string) => value.replace(/\s/g, " ");

describe("formatPrice", () => {
  it("formatea euros sin decimales innecesarios", () => {
    expect(normalize(formatPrice(3800))).toBe("38 €");
    expect(normalize(formatPrice(3850))).toBe("38,50 €");
  });

  it("añade «desde» a los precios orientativos", () => {
    expect(normalize(formatPrice(11500, true))).toBe("desde 115 €");
  });
});

describe("formatDuration", () => {
  it.each([
    [25, "25 min"],
    [60, "1 h"],
    [75, "1 h 15 min"],
    [180, "3 h"],
  ])("%i minutos → %s", (minutes, expected) => {
    expect(formatDuration(minutes)).toBe(expected);
  });
});

describe("formatOpeningRanges", () => {
  it("indica los días cerrados", () => {
    expect(formatOpeningRanges({ day: "sunday", ranges: [] })).toBe("Cerrado");
  });

  it("une los tramos de una jornada partida", () => {
    expect(
      formatOpeningRanges({
        day: "monday",
        ranges: [
          { opens: "09:00", closes: "14:00" },
          { opens: "16:00", closes: "20:00" },
        ],
      }),
    ).toBe("09:00–14:00, 16:00–20:00");
  });
});
