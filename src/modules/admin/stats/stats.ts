import { addDays, isoWeekday, toLocalDate, type LocalDate } from "@/modules/booking/zoned-time";

/**
 * Cálculos del resumen del panel (Fase 8, E-030). Puros: reciben filas reales de la base de datos
 * y nunca rellenan huecos con cifras inventadas (una semana sin visitas es un 0).
 */

/** Lunes de la semana (fecha local del salón) que contiene `date`. */
export function weekStart(date: LocalDate): LocalDate {
  return addDays(date, 1 - isoWeekday(date));
}

export interface WeekBucket {
  /** Lunes de la semana. */
  start: LocalDate;
  count: number;
}

/** Visitas completadas por semana: las `weeks` últimas semanas, la actual incluida, de antigua a reciente. */
export function visitsByWeek(
  visits: readonly Date[],
  today: LocalDate,
  timezone: string,
  weeks = 12,
): WeekBucket[] {
  const current = weekStart(today);
  const buckets: WeekBucket[] = Array.from({ length: weeks }, (_, index) => ({
    start: addDays(current, -7 * (weeks - 1 - index)),
    count: 0,
  }));
  const byStart = new Map(buckets.map((bucket) => [bucket.start, bucket]));
  for (const visit of visits) {
    const bucket = byStart.get(weekStart(toLocalDate(visit, timezone)));
    if (bucket) bucket.count += 1;
  }
  return buckets;
}

export interface ServiceShare {
  name: string;
  count: number;
  /** Porcentaje entero sobre el total del periodo. */
  percent: number;
}

/**
 * Servicios más reservados con su peso sobre el total. Se agrupan por el nombre guardado en la cita
 * (D3): si un servicio cambia de nombre, su historial conserva el nombre con el que se reservó.
 * Más allá de `top`, el resto se suma en «Otros» para no repintar una larga cola.
 */
export function serviceDistribution(
  rows: readonly { name: string; count: number }[],
  top = 6,
): { total: number; items: ServiceShare[] } {
  const total = rows.reduce((sum, row) => sum + row.count, 0);
  if (total === 0) return { total, items: [] };
  const sorted = [...rows].sort((a, b) => b.count - a.count || a.name.localeCompare(b.name, "es"));
  const head = sorted.slice(0, top);
  const rest = sorted.slice(top).reduce((sum, row) => sum + row.count, 0);
  const items = [...head, ...(rest > 0 ? [{ name: "Otros", count: rest }] : [])].map((row) => ({
    ...row,
    percent: Math.round((row.count / total) * 100),
  }));
  return { total, items };
}

/** Clientes con visitas en el periodo y cuántos de ellos han repetido (2 o más visitas). */
export function repeatCustomers(visitsPerCustomer: readonly number[]): {
  customers: number;
  repeat: number;
  percent: number;
} {
  const customers = visitsPerCustomer.filter((count) => count > 0).length;
  const repeat = visitsPerCustomer.filter((count) => count >= 2).length;
  return { customers, repeat, percent: customers ? Math.round((repeat / customers) * 100) : 0 };
}
