import { z } from "zod";

/**
 * Utilidades de validación de los formularios del panel (Fase 8). Puras: se prueban sin Next ni
 * base de datos. Todo llega como texto desde `FormData` y se valida otra vez en el servidor.
 */

/** Casilla HTML: presente («on» u otro valor) = true; ausente = false. */
export const checkbox = z.preprocess((value) => value != null && value !== "", z.boolean());

/** Entero dentro de un rango, desde un campo de texto. */
export const intField = (min: number, max: number, label: string) =>
  z.coerce
    .number({ error: `${label}: escribe un número.` })
    .int(`${label}: sin decimales.`)
    .min(min, `${label}: mínimo ${min}.`)
    .max(max, `${label}: máximo ${max}.`);

/** Texto obligatorio, sin espacios sobrantes. */
export const requiredText = (max: number, label: string) =>
  z
    .string({ error: `${label}: obligatorio.` })
    .trim()
    .min(1, `${label}: obligatorio.`)
    .max(max, `${label}: máximo ${max} caracteres.`);

/** Texto opcional: vacío → null. */
export const optionalText = (max: number, label: string) =>
  z.preprocess(
    (value) => (typeof value === "string" && value.trim() === "" ? null : value),
    z.string().trim().max(max, `${label}: máximo ${max} caracteres.`).nullable(),
  );

/** «38», «38,5» o «38.50» € → céntimos (entero). */
export function eurosToCents(value: string): number | null {
  const normalized = value.trim().replace(/\s|€/g, "").replace(",", ".");
  if (!/^\d{1,5}(\.\d{1,2})?$/.test(normalized)) return null;
  return Math.round(Number(normalized) * 100);
}

export const priceField = z
  .string({ error: "Precio: obligatorio." })
  .transform((value, context) => {
    const cents = eurosToCents(value);
    if (cents === null || cents <= 0) {
      context.addIssue({ code: "custom", message: "Precio: escribe un importe como 38 o 38,50." });
      return z.NEVER;
    }
    return cents;
  });

/** Céntimos → texto para el campo de precio («38,50»; «38» si no tiene decimales). */
export function centsToEuros(cents: number): string {
  return cents % 100 === 0 ? String(cents / 100) : (cents / 100).toFixed(2).replace(".", ",");
}

/** «HH:MM» → minutos desde medianoche, o null si no es una hora válida. */
export function timeToMinutes(value: string): number | null {
  const match = /^([01]\d|2[0-3]):([0-5]\d)$/.exec(value.trim());
  if (!match) return null;
  return Number(match[1]) * 60 + Number(match[2]);
}

/** Minutos desde medianoche → «HH:MM». */
export function minutesToClock(minutes: number): string {
  return `${String(Math.floor(minutes / 60)).padStart(2, "0")}:${String(minutes % 60).padStart(2, "0")}`;
}

/** Nombre → slug de URL («Corte & peinado» → «corte-peinado»). */
export function slugify(text: string): string {
  return text
    .toLowerCase()
    .normalize("NFD")
    .replace(/[̀-ͯ]/g, "")
    .replace(/ñ/g, "n")
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-+|-+$/g, "")
    .slice(0, 60)
    .replace(/-+$/g, "");
}

/** Primer slug libre: «balayage», «balayage-2», «balayage-3»… */
export function uniqueSlug(base: string, taken: ReadonlySet<string>): string {
  const root = base || "elemento";
  if (!taken.has(root)) return root;
  for (let index = 2; ; index += 1) {
    const candidate = `${root}-${index}`;
    if (!taken.has(candidate)) return candidate;
  }
}

/** Mensaje del primer error de validación, para mostrarlo junto al formulario. */
export function firstIssue(error: { issues: { message: string }[] }): string {
  return error.issues[0]?.message ?? "Revisa los datos.";
}

/** Tramos horarios: cada uno abre antes de cerrar y no se solapan entre sí. */
export function validRanges(ranges: readonly { startsAt: number; endsAt: number }[]): boolean {
  const sorted = [...ranges].sort((a, b) => a.startsAt - b.startsAt);
  return sorted.every(
    (range, index) =>
      range.startsAt < range.endsAt && (index === 0 || sorted[index - 1]!.endsAt <= range.startsAt),
  );
}

/**
 * Horario semanal desde un formulario con dos tramos por día (jornada partida):
 * campos `d{1-7}-{0|1}-start` y `d{1-7}-{0|1}-end` en «HH:MM». Un tramo vacío se ignora.
 */
export function readWeeklyRanges(
  formData: FormData,
):
  | { ok: true; ranges: { weekday: number; startsAt: number; endsAt: number }[] }
  | { ok: false; message: string } {
  const ranges: { weekday: number; startsAt: number; endsAt: number }[] = [];
  const DAY = ["", "lunes", "martes", "miércoles", "jueves", "viernes", "sábado", "domingo"];
  for (let weekday = 1; weekday <= 7; weekday += 1) {
    const day: { startsAt: number; endsAt: number }[] = [];
    for (const slot of [0, 1]) {
      const start = String(formData.get(`d${weekday}-${slot}-start`) ?? "").trim();
      const end = String(formData.get(`d${weekday}-${slot}-end`) ?? "").trim();
      if (!start && !end) continue;
      const startsAt = timeToMinutes(start);
      const endsAt = timeToMinutes(end);
      if (startsAt === null || endsAt === null) {
        return { ok: false, message: `El ${DAY[weekday]}: completa la hora de inicio y de fin.` };
      }
      day.push({ startsAt, endsAt });
    }
    if (!validRanges(day)) {
      return {
        ok: false,
        message: `El ${DAY[weekday]}: cada tramo debe empezar antes de acabar y no solaparse.`,
      };
    }
    ranges.push(...day.map((range) => ({ weekday, ...range })));
  }
  return { ok: true, ranges };
}
