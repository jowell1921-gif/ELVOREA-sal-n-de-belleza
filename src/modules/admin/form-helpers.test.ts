import { describe, expect, it } from "vitest";

import {
  centsToEuros,
  checkbox,
  eurosToCents,
  minutesToClock,
  readWeeklyRanges,
  slugify,
  timeToMinutes,
  uniqueSlug,
  validRanges,
} from "./form-helpers";

describe("utilidades de los formularios del panel", () => {
  it("convierte euros a céntimos sin errores de redondeo", () => {
    expect(eurosToCents("38")).toBe(3800);
    expect(eurosToCents("38,5")).toBe(3850);
    expect(eurosToCents("38.50 €")).toBe(3850);
    expect(eurosToCents("0,1")).toBe(10);
    expect(eurosToCents("abc")).toBeNull();
    expect(eurosToCents("38,555")).toBeNull();
    expect(centsToEuros(3800)).toBe("38");
    expect(centsToEuros(3850)).toBe("38,50");
  });

  it("lee casillas y horas", () => {
    expect(checkbox.parse("on")).toBe(true);
    expect(checkbox.parse(null)).toBe(false);
    expect(timeToMinutes("09:30")).toBe(570);
    expect(timeToMinutes("24:00")).toBeNull();
    expect(minutesToClock(570)).toBe("09:30");
  });

  it("genera slugs de URL únicos", () => {
    expect(slugify("Corte & peinado de Señora")).toBe("corte-peinado-de-senora");
    expect(slugify("  Balayage  ")).toBe("balayage");
    expect(uniqueSlug("balayage", new Set(["balayage", "balayage-2"]))).toBe("balayage-3");
    expect(uniqueSlug("", new Set())).toBe("elemento");
  });

  it("valida tramos horarios sin solapes", () => {
    expect(
      validRanges([
        { startsAt: 600, endsAt: 840 },
        { startsAt: 960, endsAt: 1200 },
      ]),
    ).toBe(true);
    expect(
      validRanges([
        { startsAt: 600, endsAt: 900 },
        { startsAt: 840, endsAt: 1200 },
      ]),
    ).toBe(false);
    expect(validRanges([{ startsAt: 900, endsAt: 600 }])).toBe(false);
  });

  it("lee un horario semanal con jornada partida y días cerrados", () => {
    const form = new FormData();
    form.set("d2-0-start", "10:00");
    form.set("d2-0-end", "14:00");
    form.set("d2-1-start", "16:00");
    form.set("d2-1-end", "20:00");
    form.set("d6-0-start", "09:30");
    form.set("d6-0-end", "15:00");
    expect(readWeeklyRanges(form)).toEqual({
      ok: true,
      ranges: [
        { weekday: 2, startsAt: 600, endsAt: 840 },
        { weekday: 2, startsAt: 960, endsAt: 1200 },
        { weekday: 6, startsAt: 570, endsAt: 900 },
      ],
    });
    form.set("d3-0-start", "10:00");
    expect(readWeeklyRanges(form)).toEqual({
      ok: false,
      message: "El miércoles: completa la hora de inicio y de fin.",
    });
  });
});
