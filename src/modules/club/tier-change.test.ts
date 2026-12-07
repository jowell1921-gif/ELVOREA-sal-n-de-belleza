import { describe, expect, it } from "vitest";

import type { ClubProgram } from "./club-repository";
import { tierReachedByVisit } from "./tier-change";

const program: ClubProgram = {
  windowMonths: 12,
  active: true,
  tiers: [
    {
      code: "ESSENTIAL",
      name: "Essential",
      description: "",
      minVisits: 1,
      sortOrder: 0,
      benefits: [],
    },
    { code: "PREMIUM", name: "Premium", description: "", minVisits: 4, sortOrder: 1, benefits: [] },
    { code: "VIP", name: "VIP", description: "", minVisits: 8, sortOrder: 2, benefits: [] },
  ],
};
const NOW = new Date("2026-12-07T12:00:00Z");
const day = (value: string) => new Date(`${value}T10:00:00Z`);

describe("subida de nivel por una visita", () => {
  it("la primera visita da Essential y la cuarta, Premium", () => {
    expect(tierReachedByVisit(program, [day("2026-12-01")], day("2026-12-01"), NOW)?.code).toBe(
      "ESSENTIAL",
    );
    const four = ["2026-03-01", "2026-06-01", "2026-09-01", "2026-12-01"].map(day);
    expect(tierReachedByVisit(program, four, day("2026-12-01"), NOW)?.code).toBe("PREMIUM");
  });

  it("si el nivel no cambia, no hay aviso", () => {
    const two = ["2026-09-01", "2026-12-01"].map(day);
    expect(tierReachedByVisit(program, two, day("2026-12-01"), NOW)).toBeNull();
  });
});
