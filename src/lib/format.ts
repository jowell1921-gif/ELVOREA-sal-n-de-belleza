import type { OpeningHours, Weekday } from "@/content/schemas";

// Dos formatos: euros enteros sin decimales y, si hay céntimos, siempre dos cifras («38,50 €»,
// nunca «38,5 €»).
const wholeEuro = new Intl.NumberFormat("es-ES", {
  style: "currency",
  currency: "EUR",
  maximumFractionDigits: 0,
});
const euroWithCents = new Intl.NumberFormat("es-ES", { style: "currency", currency: "EUR" });

/** 3800 → «38 €»; 3850 → «38,50 €». Con `from`, «desde 38 €». */
export function formatPrice(cents: number, from = false): string {
  const formatter = cents % 100 === 0 ? wholeEuro : euroWithCents;
  const amount = formatter.format(cents / 100);
  return from ? `desde ${amount}` : amount;
}

/** 45 → «45 min»; 60 → «1 h»; 75 → «1 h 15 min». */
export function formatDuration(minutes: number): string {
  const hours = Math.floor(minutes / 60);
  const rest = minutes % 60;
  if (hours === 0) return `${rest} min`;
  return rest === 0 ? `${hours} h` : `${hours} h ${rest} min`;
}

export const weekdayNames: Record<Weekday, string> = {
  monday: "Lunes",
  tuesday: "Martes",
  wednesday: "Miércoles",
  thursday: "Jueves",
  friday: "Viernes",
  saturday: "Sábado",
  sunday: "Domingo",
};

/** «10:00–20:00», varios tramos separados por coma, o «Cerrado». */
export function formatOpeningRanges(entry: OpeningHours): string {
  if (entry.ranges.length === 0) return "Cerrado";
  return entry.ranges.map((range) => `${range.opens}–${range.closes}`).join(", ");
}
