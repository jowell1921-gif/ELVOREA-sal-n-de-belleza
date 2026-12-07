import { salon } from "@/content/salon";

/** Fecha y hora en la zona del salón: el panel siempre muestra la hora local del establecimiento. */
const dateTime = new Intl.DateTimeFormat("es-ES", {
  dateStyle: "medium",
  timeStyle: "short",
  timeZone: salon.timezone,
});

export function formatDateTime(date: Date): string {
  return dateTime.format(date);
}
