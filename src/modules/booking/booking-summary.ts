import { bookingReference, type BookingSummary } from "./booking-api";
import { minutesToTime, toLocalDate, toLocalMinutes } from "./zoned-time";

/** Resumen de una cita guardada, con fecha y hora en la zona del salón. */
export function toBookingSummary(
  appointment: {
    id: string;
    serviceName: string;
    professionalName: string;
    startsAt: Date;
    durationMinutes: number;
    priceCents: number;
    priceFrom: boolean;
  },
  timezone: string,
): BookingSummary {
  return {
    reference: bookingReference(appointment.id),
    serviceName: appointment.serviceName,
    professionalName: appointment.professionalName,
    date: toLocalDate(appointment.startsAt, timezone),
    time: minutesToTime(toLocalMinutes(appointment.startsAt, timezone)),
    durationMinutes: appointment.durationMinutes,
    priceCents: appointment.priceCents,
    priceFrom: appointment.priceFrom,
  };
}
