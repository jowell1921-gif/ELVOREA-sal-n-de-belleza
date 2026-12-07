import "server-only";

import { getPrisma } from "@/lib/server/db";

import {
  createClubRepository,
  membershipFor,
  type ClubMembership,
  type ClubProgram,
} from "./club-repository";

export const clubRepository = () => createClubRepository(getPrisma());

/** Programa publicado (solo beneficios aprobados) y nivel actual del cliente. */
export async function getCustomerMembership(
  customerId: string,
  now: Date,
): Promise<{ program: ClubProgram; membership: ClubMembership; visits: Date[] } | null> {
  const repository = clubRepository();
  const program = await repository.getProgram({ approvedOnly: true });
  if (!program) return null;
  const visits = await repository.completedVisits(customerId, program.windowMonths, now);
  return { program, membership: membershipFor(program, visits, now), visits };
}
