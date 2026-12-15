import { describe, expect, it } from "vitest";

import { repeatCustomers, serviceDistribution, visitsByWeek, weekStart } from "./stats";

const TZ = "Europe/Madrid";

describe("estadísticas del panel", () => {
  it("agrupa por semanas de lunes a domingo en la hora del salón", () => {
    expect(weekStart("2026-12-14")).toBe("2026-12-14"); // lunes
    expect(weekStart("2026-12-20")).toBe("2026-12-14"); // domingo
    // Domingo 23:30 en Madrid = 22:30 UTC: cuenta en la semana del domingo, no en la siguiente.
    const weeks = visitsByWeek(
      [
        new Date("2026-12-13T22:30:00Z"),
        new Date("2026-12-15T10:00:00Z"),
        new Date("2026-01-01T10:00:00Z"),
      ],
      "2026-12-16",
      TZ,
      3,
    );
    expect(weeks).toEqual([
      { start: "2026-11-30", count: 0 },
      { start: "2026-12-07", count: 1 },
      { start: "2026-12-14", count: 1 },
    ]);
  });

  it("las semanas sin visitas valen 0 y las visitas antiguas no cuentan", () => {
    const weeks = visitsByWeek([new Date("2025-01-01T10:00:00Z")], "2026-12-16", TZ);
    expect(weeks).toHaveLength(12);
    expect(weeks.every((week) => week.count === 0)).toBe(true);
  });

  it("calcula los servicios más reservados y agrupa el resto en «Otros»", () => {
    const result = serviceDistribution(
      [
        { name: "Corte", count: 5 },
        { name: "Balayage", count: 3 },
        { name: "Manicura", count: 1 },
        { name: "Pedicura", count: 1 },
      ],
      2,
    );
    expect(result.total).toBe(10);
    expect(result.items).toEqual([
      { name: "Corte", count: 5, percent: 50 },
      { name: "Balayage", count: 3, percent: 30 },
      { name: "Otros", count: 2, percent: 20 },
    ]);
    expect(serviceDistribution([])).toEqual({ total: 0, items: [] });
  });

  it("cuenta los clientes recurrentes sin dividir entre cero", () => {
    expect(repeatCustomers([1, 2, 5, 1])).toEqual({ customers: 4, repeat: 2, percent: 50 });
    expect(repeatCustomers([])).toEqual({ customers: 0, repeat: 0, percent: 0 });
  });
});
