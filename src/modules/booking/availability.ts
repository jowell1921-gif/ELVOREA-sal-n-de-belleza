import {
  addDays,
  isoWeekday,
  minutesToTime,
  toLocalDate,
  zonedTimeToUtc,
  type LocalDate,
} from "./zoned-time";

/**
 * Motor de disponibilidad: lógica pura, sin base de datos ni red (se prueba con datos en memoria).
 *
 * Una hora de inicio es válida para un profesional si:
 * 1. El día está dentro de la ventana de reserva (de hoy a hoy + horizonte) y el salón no cierra.
 * 2. Todo el bloque (duración + preparación) cabe en un tramo del horario comercial Y del horario
 *    de ese profesional.
 * 3. Empieza con la antelación mínima respecto a ahora.
 * 4. No se solapa con sus citas activas ni con sus ausencias.
 *
 * Las horas que se ofrecen siguen una rejilla fija (cada `slotIntervalMinutes` desde medianoche).
 */

/** Tramo en minutos desde medianoche local, [start, end). */
export interface MinuteRange {
  start: number;
  end: number;
}

/** Intervalo ocupado en la agenda, en instantes reales, [startsAt, endsAt). */
export interface BusyInterval {
  startsAt: Date;
  endsAt: Date;
}

export interface BookingRules {
  timezone: string;
  leadMinutes: number;
  horizonDays: number;
  slotIntervalMinutes: number;
}

export interface ProfessionalAgenda {
  id: string;
  /** Horario semanal: tramos por día ISO (1–7). */
  weeklyRanges: ReadonlyMap<number, readonly MinuteRange[]>;
  /** Citas activas y ausencias. */
  busy: readonly BusyInterval[];
}

export interface AvailabilityInput {
  rules: BookingRules;
  now: Date;
  /** Horario comercial semanal: tramos por día ISO (1–7). */
  businessHours: ReadonlyMap<number, readonly MinuteRange[]>;
  /** Fechas locales en las que el salón cierra de forma excepcional. */
  closedDates: ReadonlySet<LocalDate>;
  /** Minutos que bloquea el servicio: duración + preparación. */
  blockMinutes: number;
  professionals: readonly ProfessionalAgenda[];
}

/** Hora disponible: hora local y profesionales libres a esa hora. */
export interface Slot {
  time: string;
  startsAt: Date;
  professionalIds: string[];
}

/** Primer y último día reservables, en fecha local del salón. */
export function bookingWindow(
  rules: BookingRules,
  now: Date,
): { first: LocalDate; last: LocalDate } {
  const today = toLocalDate(now, rules.timezone);
  return { first: today, last: addDays(today, rules.horizonDays) };
}

/** Intersección de dos listas de tramos (cada lista sin solapes internos). */
export function intersectRanges(
  a: readonly MinuteRange[],
  b: readonly MinuteRange[],
): MinuteRange[] {
  const result: MinuteRange[] = [];
  for (const x of a) {
    for (const y of b) {
      const start = Math.max(x.start, y.start);
      const end = Math.min(x.end, y.end);
      if (start < end) result.push({ start, end });
    }
  }
  return result.sort((first, second) => first.start - second.start);
}

function overlaps(startsAt: Date, endsAt: Date, busy: readonly BusyInterval[]): boolean {
  return busy.some((interval) => startsAt < interval.endsAt && interval.startsAt < endsAt);
}

/** Horas disponibles de un día, ordenadas. Lista vacía si el día no es reservable. */
export function computeDaySlots(input: AvailabilityInput, date: LocalDate): Slot[] {
  const { rules, now } = input;
  const { first, last } = bookingWindow(rules, now);
  if (date < first || date > last || input.closedDates.has(date)) return [];

  const weekday = isoWeekday(date);
  const business = input.businessHours.get(weekday) ?? [];
  if (business.length === 0) return [];

  const earliest = now.getTime() + rules.leadMinutes * 60_000;
  const step = rules.slotIntervalMinutes;
  const byTime = new Map<number, Slot>();

  for (const professional of input.professionals) {
    const ranges = intersectRanges(business, professional.weeklyRanges.get(weekday) ?? []);
    for (const range of ranges) {
      for (
        let minute = Math.ceil(range.start / step) * step;
        minute + input.blockMinutes <= range.end;
        minute += step
      ) {
        const startsAt = zonedTimeToUtc(date, minute, rules.timezone);
        if (startsAt.getTime() < earliest) continue;
        // El fin se calcula sobre el instante real: correcto también el día del cambio de hora.
        const endsAt = new Date(startsAt.getTime() + input.blockMinutes * 60_000);
        if (overlaps(startsAt, endsAt, professional.busy)) continue;

        const slot = byTime.get(minute);
        if (slot) slot.professionalIds.push(professional.id);
        else
          byTime.set(minute, {
            time: minutesToTime(minute),
            startsAt,
            professionalIds: [professional.id],
          });
      }
    }
  }

  return [...byTime.entries()].sort(([a], [b]) => a - b).map(([, slot]) => slot);
}

/**
 * Profesional asignado cuando la persona no tiene preferencia: el que menos citas tiene ese día
 * (reparte el trabajo) y, a igualdad, el primero en el orden del equipo.
 */
export function pickProfessional(
  candidateIds: readonly string[],
  appointmentsThatDay: ReadonlyMap<string, number>,
  teamOrder: readonly string[],
): string | undefined {
  return [...candidateIds].sort(
    (a, b) =>
      (appointmentsThatDay.get(a) ?? 0) - (appointmentsThatDay.get(b) ?? 0) ||
      teamOrder.indexOf(a) - teamOrder.indexOf(b),
  )[0];
}
