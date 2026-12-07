import { parseLocalDate, type LocalDate } from "./zoned-time";

/**
 * Fechas locales del salón en texto. Se formatean como UTC a partir de la fecha de calendario: así
 * el resultado no depende de la zona horaria del navegador ni del servidor.
 */
const longFormat = new Intl.DateTimeFormat("es-ES", {
  weekday: "long",
  day: "numeric",
  month: "long",
  year: "numeric",
  timeZone: "UTC",
});
const monthFormat = new Intl.DateTimeFormat("es-ES", {
  month: "long",
  year: "numeric",
  timeZone: "UTC",
});

function calendarDate(date: LocalDate): Date {
  const { year, month, day } = parseLocalDate(date);
  return new Date(Date.UTC(year, month - 1, day));
}

/** «martes, 8 de diciembre de 2026». */
export function formatLocalDateLong(date: LocalDate): string {
  return longFormat.format(calendarDate(date));
}

/** «diciembre de 2026». */
export function formatMonth(date: LocalDate): string {
  return monthFormat.format(calendarDate(date));
}
