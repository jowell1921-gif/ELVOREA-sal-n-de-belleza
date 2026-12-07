import { describe, expect, it } from "vitest";

import {
  bookingWindow,
  computeDaySlots,
  intersectRanges,
  pickProfessional,
  type AvailabilityInput,
  type ProfessionalAgenda,
} from "./availability";
import {
  addDays,
  isoWeekday,
  isValidLocalDate,
  timeToMinutes,
  toLocalDate,
  toLocalMinutes,
  zonedTimeToUtc,
} from "./zoned-time";

const TZ = "Europe/Madrid";

describe("horas en la zona del salón", () => {
  it("convierte hora local a UTC en invierno (+1) y en verano (+2)", () => {
    expect(zonedTimeToUtc("2026-12-08", 600, TZ).toISOString()).toBe("2026-12-08T09:00:00.000Z");
    expect(zonedTimeToUtc("2027-07-06", 600, TZ).toISOString()).toBe("2027-07-06T08:00:00.000Z");
  });

  it("resuelve los días del cambio de hora", () => {
    // 28/03/2027: a las 02:00 pasan a ser las 03:00. Las 02:30 no existen: se toma el instante tras el salto.
    expect(zonedTimeToUtc("2027-03-28", 150, TZ).toISOString()).toBe("2027-03-28T01:30:00.000Z");
    expect(zonedTimeToUtc("2027-03-28", 600, TZ).toISOString()).toBe("2027-03-28T08:00:00.000Z");
    // 31/10/2027: las 10:00 ya son horario de invierno.
    expect(zonedTimeToUtc("2027-10-31", 600, TZ).toISOString()).toBe("2027-10-31T09:00:00.000Z");
  });

  it("obtiene fecha y minutos locales de un instante", () => {
    const instant = new Date("2026-12-31T23:30:00Z");
    expect(toLocalDate(instant, TZ)).toBe("2027-01-01");
    expect(toLocalMinutes(instant, TZ)).toBe(30);
  });

  it("calcula días de la semana y suma días en el calendario", () => {
    expect(isoWeekday("2026-12-07")).toBe(1);
    expect(isoWeekday("2026-12-13")).toBe(7);
    expect(addDays("2026-12-31", 1)).toBe("2027-01-01");
    expect(addDays("2027-03-01", -1)).toBe("2027-02-28");
  });

  it("valida fechas y horas", () => {
    expect(isValidLocalDate("2027-02-29")).toBe(false);
    expect(isValidLocalDate("2028-02-29")).toBe(true);
    expect(timeToMinutes("09:45")).toBe(585);
    expect(timeToMinutes("24:00")).toBeNull();
  });
});

describe("intersección de tramos", () => {
  it("devuelve solo la parte común (jornada partida incluida)", () => {
    expect(
      intersectRanges(
        [{ start: 600, end: 1200 }],
        [
          { start: 540, end: 840 },
          { start: 960, end: 1260 },
        ],
      ),
    ).toEqual([
      { start: 600, end: 840 },
      { start: 960, end: 1200 },
    ]);
  });
});

// Martes 08/12/2026, salón de 10:00 a 14:00; «ahora» es el lunes anterior.
const DATE = "2026-12-08";
const at = (time: string) => zonedTimeToUtc(DATE, timeToMinutes(time)!, TZ);

function agenda(id: string, busy: ProfessionalAgenda["busy"] = []): ProfessionalAgenda {
  return { id, weeklyRanges: new Map([[2, [{ start: 600, end: 840 }]]]), busy };
}

function input(overrides: Partial<AvailabilityInput> = {}): AvailabilityInput {
  return {
    rules: { timezone: TZ, leadMinutes: 120, horizonDays: 60, slotIntervalMinutes: 30 },
    now: new Date("2026-12-07T09:00:00Z"),
    businessHours: new Map([[2, [{ start: 600, end: 840 }]]]),
    closedDates: new Set(),
    blockMinutes: 60,
    professionals: [agenda("ana")],
    ...overrides,
  };
}

const times = (data: AvailabilityInput, date = DATE) =>
  computeDaySlots(data, date).map((slot) => slot.time);

describe("motor de disponibilidad", () => {
  it("ofrece las horas en las que cabe el servicio completo antes del cierre", () => {
    expect(times(input())).toEqual(["10:00", "10:30", "11:00", "11:30", "12:00", "12:30", "13:00"]);
  });

  it("respeta la duración más el tiempo de preparación", () => {
    expect(times(input({ blockMinutes: 150 }))).toEqual(["10:00", "10:30", "11:00", "11:30"]);
  });

  it("descarta las horas que se solapan con citas o ausencias", () => {
    const busy = [{ startsAt: at("11:00"), endsAt: at("12:00") }];
    expect(times(input({ professionals: [agenda("ana", busy)] }))).toEqual([
      "10:00",
      "12:00",
      "12:30",
      "13:00",
    ]);
  });

  it("no ofrece nada en días cerrados, festivos, pasados o fuera del horizonte", () => {
    expect(times(input(), "2026-12-07")).toEqual([]); // lunes: el salón no abre
    expect(times(input({ closedDates: new Set([DATE]) }))).toEqual([]);
    expect(times(input({ now: new Date("2026-12-09T09:00:00Z") }))).toEqual([]);
    expect(times(input({ rules: { ...input().rules, horizonDays: 0 } }))).toEqual([]);
  });

  it("exige la antelación mínima el mismo día", () => {
    // Martes a las 10:40 en Madrid (09:40 UTC) + 2 h de antelación → desde las 12:40.
    const now = new Date("2026-12-08T09:40:00Z");
    expect(times(input({ now }))).toEqual(["13:00"]);
  });

  it("solo usa las horas en que trabaja el profesional dentro del horario comercial", () => {
    const partTime: ProfessionalAgenda = {
      id: "luis",
      weeklyRanges: new Map([[2, [{ start: 720, end: 1000 }]]]),
      busy: [],
    };
    expect(times(input({ professionals: [partTime] }))).toEqual(["12:00", "12:30", "13:00"]);
  });

  it("con varios profesionales, une las horas e indica quién está libre", () => {
    const busy = [{ startsAt: at("10:00"), endsAt: at("11:00") }];
    const slots = computeDaySlots(
      input({ professionals: [agenda("ana", busy), agenda("eva")] }),
      DATE,
    );
    expect(slots[0]).toMatchObject({ time: "10:00", professionalIds: ["eva"] });
    expect(slots[2]).toMatchObject({ time: "11:00", professionalIds: ["ana", "eva"] });
    expect(slots[0]?.startsAt.toISOString()).toBe("2026-12-08T09:00:00.000Z");
  });

  it("calcula la ventana de reserva en fecha local", () => {
    expect(bookingWindow(input().rules, new Date("2026-12-07T23:30:00Z"))).toEqual({
      first: "2026-12-08",
      last: "2027-02-06",
    });
  });
});

describe("asignación sin preferencia de profesional", () => {
  it("elige a quien menos citas tiene ese día y, si empatan, el orden del equipo", () => {
    const order = ["ana", "eva", "luis"];
    expect(pickProfessional(["eva", "ana"], new Map(), order)).toBe("ana");
    expect(
      pickProfessional(
        ["ana", "eva"],
        new Map([
          ["ana", 3],
          ["eva", 1],
        ]),
        order,
      ),
    ).toBe("eva");
    expect(pickProfessional([], new Map(), order)).toBeUndefined();
  });
});
