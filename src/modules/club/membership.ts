/**
 * Cálculo del nivel del Beauty Club (E-019). Lógica pura: sin base de datos ni red.
 *
 * - Cuentan solo las visitas COMPLETADAS (las marca el salón) dentro de una ventana móvil de N meses.
 * - El nivel es el más alto cuyo umbral se alcanza.
 * - La fecha de revisión es el día en que, sin visitas nuevas, el número de visitas de la ventana
 *   bajaría del umbral del nivel actual (la visita que lo sostiene sale de la ventana).
 *
 * El resultado nunca se guarda: se recalcula en cada consulta, así no hay estados desincronizados
 * ni nada que el navegador pueda manipular.
 */

export interface TierRule<Code extends string = string> {
  code: Code;
  name: string;
  minVisits: number;
}

export interface MembershipInput<Code extends string = string> {
  tiers: readonly TierRule<Code>[];
  windowMonths: number;
  /** Inicio de las citas completadas (en cualquier orden). */
  completedVisits: readonly Date[];
  now: Date;
}

export interface MembershipStatus<Code extends string = string> {
  /** Nivel actual; null si todavía no se alcanza el primero. */
  tier: TierRule<Code> | null;
  visitsInWindow: number;
  windowStart: Date;
  /** Siguiente nivel y visitas que faltan; null en el nivel más alto. */
  next: { tier: TierRule<Code>; remaining: number; progress: number } | null;
  /** Día en que se revisa el nivel actual si no hay visitas nuevas; null sin nivel o con umbral 0. */
  reviewDate: Date | null;
}

/** Suma meses de calendario; si el día no existe en el mes destino, usa el último (31 → 28/29/30). */
export function addMonths(date: Date, months: number): Date {
  const result = new Date(date.getTime());
  const day = result.getUTCDate();
  result.setUTCDate(1);
  result.setUTCMonth(result.getUTCMonth() + months);
  const lastDay = new Date(
    Date.UTC(result.getUTCFullYear(), result.getUTCMonth() + 1, 0),
  ).getUTCDate();
  result.setUTCDate(Math.min(day, lastDay));
  return result;
}

export function computeMembership<Code extends string>(
  input: MembershipInput<Code>,
): MembershipStatus<Code> {
  const tiers = [...input.tiers].sort((a, b) => a.minVisits - b.minVisits);
  const windowStart = addMonths(input.now, -input.windowMonths);

  // Más reciente primero; se ignora lo que está fuera de la ventana (o en el futuro).
  const counted = input.completedVisits
    .filter((visit) => visit > windowStart && visit <= input.now)
    .sort((a, b) => b.getTime() - a.getTime());
  const visitsInWindow = counted.length;

  const tier = tiers.filter((rule) => visitsInWindow >= rule.minVisits).at(-1) ?? null;
  const nextTier = tiers.find((rule) => rule.minVisits > visitsInWindow) ?? null;

  const floor = tier?.minVisits ?? 0;
  const next = nextTier
    ? {
        tier: nextTier,
        remaining: nextTier.minVisits - visitsInWindow,
        progress: (visitsInWindow - floor) / (nextTier.minVisits - floor),
      }
    : null;

  // La visita número «umbral» (contando desde la más reciente) es la que sostiene el nivel.
  const anchor = tier && tier.minVisits > 0 ? counted[tier.minVisits - 1] : undefined;
  const reviewDate = anchor ? addMonths(anchor, input.windowMonths) : null;

  return { tier, visitsInWindow, windowStart, next, reviewDate };
}
