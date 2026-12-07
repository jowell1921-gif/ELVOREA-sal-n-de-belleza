import { describe, expect, it } from "vitest";

import { addMonths, computeMembership } from "./membership";

const TIERS = [
  { code: "VIP", name: "VIP", minVisits: 8 },
  { code: "ESSENTIAL", name: "Essential", minVisits: 1 },
  { code: "PREMIUM", name: "Premium", minVisits: 4 },
] as const;

const NOW = new Date("2026-12-07T12:00:00Z");
/** Visitas en días concretos (YYYY-MM-DD, a las 10:00 UTC). */
const visits = (...days: string[]) => days.map((day) => new Date(`${day}T10:00:00Z`));

const membership = (completedVisits: Date[], windowMonths = 12) =>
  computeMembership({ tiers: TIERS, windowMonths, completedVisits, now: NOW });

describe("nivel del Beauty Club", () => {
  it("sin visitas no hay nivel y la primera visita da Essential", () => {
    const none = membership([]);
    expect(none.tier).toBeNull();
    expect(none.next).toMatchObject({ tier: { code: "ESSENTIAL" }, remaining: 1, progress: 0 });
    expect(none.reviewDate).toBeNull();

    expect(membership(visits("2026-11-02")).tier?.code).toBe("ESSENTIAL");
  });

  it("4 visitas en la ventana dan Premium; 8 dan VIP, el nivel más alto", () => {
    const premium = membership(visits("2026-01-10", "2026-04-10", "2026-07-10", "2026-10-10"));
    expect(premium.tier?.code).toBe("PREMIUM");
    expect(premium.next).toMatchObject({ tier: { code: "VIP" }, remaining: 4, progress: 0 });

    const eight = Array.from({ length: 8 }, (_, index) => addMonths(NOW, -(index + 1)));
    const vip = membership(eight);
    expect(vip.tier?.code).toBe("VIP");
    expect(vip.next).toBeNull();
  });

  it("las visitas de hace más de 12 meses no cuentan (continuidad)", () => {
    const status = membership(visits("2025-06-01", "2025-08-01", "2025-11-01", "2026-03-01"));
    expect(status.visitsInWindow).toBe(1);
    expect(status.tier?.code).toBe("ESSENTIAL");
  });

  it("el progreso es el tramo recorrido entre el nivel actual y el siguiente", () => {
    // 2 visitas: Essential (1) → Premium (4): 1 de 3 pasos.
    const status = membership(visits("2026-09-01", "2026-11-01"));
    expect(status.next?.remaining).toBe(2);
    expect(status.next?.progress).toBeCloseTo(1 / 3);
  });

  it("la fecha de revisión es cuando la visita que sostiene el nivel sale de la ventana", () => {
    // Premium con 5 visitas: la 4.ª más reciente (2026-03-15) lo sostiene → revisión 2027-03-15.
    const status = membership(
      visits("2026-01-20", "2026-03-15", "2026-06-01", "2026-09-01", "2026-11-20"),
    );
    expect(status.tier?.code).toBe("PREMIUM");
    expect(status.reviewDate?.toISOString().slice(0, 10)).toBe("2027-03-15");
  });

  it("ignora visitas futuras y respeta una ventana configurada distinta", () => {
    const status = membership(visits("2026-12-20", "2026-08-01"), 3);
    expect(status.visitsInWindow).toBe(0);
    expect(status.tier).toBeNull();
  });

  it("un nivel con umbral 0 se tiene desde el principio, sin fecha de revisión", () => {
    const status = computeMembership({
      tiers: [{ code: "ESSENTIAL", name: "Essential", minVisits: 0 }],
      windowMonths: 12,
      completedVisits: [],
      now: NOW,
    });
    expect(status.tier?.code).toBe("ESSENTIAL");
    expect(status.reviewDate).toBeNull();
  });
});

describe("addMonths", () => {
  it("ajusta los días que no existen en el mes destino", () => {
    expect(addMonths(new Date("2026-03-31T10:00:00Z"), -1).toISOString()).toBe(
      "2026-02-28T10:00:00.000Z",
    );
    expect(addMonths(new Date("2024-02-29T10:00:00Z"), 12).toISOString()).toBe(
      "2025-02-28T10:00:00.000Z",
    );
  });
});
