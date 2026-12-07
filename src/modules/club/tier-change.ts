import type { ClubProgram, ClubTier } from "./club-repository";
import { membershipFor } from "./club-repository";

/**
 * Nivel nuevo si la visita recién completada hace subir al cliente; null si sigue igual. Se compara
 * el nivel con y sin esa visita (función pura: se prueba sin base de datos).
 */
export function tierReachedByVisit(
  program: ClubProgram,
  visitsIncludingNew: Date[],
  newVisit: Date,
  now: Date,
): ClubTier | null {
  const index = visitsIncludingNew.findIndex((visit) => visit.getTime() === newVisit.getTime());
  if (index === -1) return null;
  const without = visitsIncludingNew.filter((_, position) => position !== index);
  const before = membershipFor(program, without, now).tier;
  const after = membershipFor(program, visitsIncludingNew, now).tier;
  if (!after || after.code === before?.code) return null;
  if (before && after.minVisits <= before.minVisits) return null;
  return program.tiers.find((tier) => tier.code === after.code) ?? null;
}
