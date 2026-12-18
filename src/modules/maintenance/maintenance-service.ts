import type { PrismaClient } from "@/generated/prisma/client";
import type { AccountRepository } from "@/modules/account/account-repository";

import { ANONYMIZE_BATCH, retentionCutoffs } from "./retention";

export type MaintenanceReport = {
  contactMessagesDeleted: number;
  loginCodesDeleted: number;
  sessionsDeleted: number;
  customersAnonymized: number;
};

/**
 * Tarea diaria (E-034). Además de aplicar los plazos de conservación, sus consultas mantienen
 * activo el proyecto de Supabase, que en el plan gratuito se pausa tras 7 días sin actividad.
 *
 * La anonimización reutiliza la supresión de «Mi cuenta» (`deleteAccount`): mismas reglas en los
 * tres sitios. No se toca a los miembros del Beauty Club (se unieron de forma expresa y pueden
 * salir cuando quieran) ni a quien tiene una cita desde la fecha de corte.
 */
export async function runDailyMaintenance(
  prisma: PrismaClient,
  accounts: AccountRepository,
  now: Date,
): Promise<MaintenanceReport> {
  const { retainedSince, expiredCodesBefore } = retentionCutoffs(now);

  // Sus consentimientos se borran en cascada.
  const messages = await prisma.contactMessage.deleteMany({
    where: { createdAt: { lt: retainedSince } },
  });
  const codes = await prisma.customerLoginCode.deleteMany({
    where: { expiresAt: { lt: expiredCodesBefore } },
  });
  const sessions = await prisma.customerSession.deleteMany({ where: { expiresAt: { lt: now } } });

  const stale = await prisma.customer.findMany({
    where: {
      anonymizedAt: null,
      clubJoinedAt: null,
      createdAt: { lt: retainedSince },
      appointments: { none: { startsAt: { gte: retainedSince } } },
    },
    select: { email: true },
    orderBy: { createdAt: "asc" },
    take: ANONYMIZE_BATCH,
  });
  for (const customer of stale) await accounts.deleteAccount(customer.email, now);

  return {
    contactMessagesDeleted: messages.count,
    loginCodesDeleted: codes.count,
    sessionsDeleted: sessions.count,
    customersAnonymized: stale.length,
  };
}
