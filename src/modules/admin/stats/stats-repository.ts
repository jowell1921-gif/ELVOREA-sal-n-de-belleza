import type { PrismaClient } from "@/generated/prisma/client";
import { addDays, zonedTimeToUtc, type LocalDate } from "@/modules/booking/zoned-time";

import { repeatCustomers, serviceDistribution, visitsByWeek, weekStart } from "./stats";

/** Periodos de cada indicador (se muestran junto a la cifra). */
export const STATS_PERIODS = { weeks: 12, servicesDays: 90, repeatMonths: 12, upcomingDays: 7 };

/** Datos del resumen del panel (Fase 8, E-030): solo filas reales de la base de datos. */
export function createStatsRepository(prisma: PrismaClient, timezone: string) {
  return {
    async overview(today: LocalDate, now: Date) {
      const firstWeek = addDays(weekStart(today), -7 * (STATS_PERIODS.weeks - 1));
      const servicesFrom = zonedTimeToUtc(addDays(today, -STATS_PERIODS.servicesDays), 0, timezone);
      const repeatFrom = new Date(now);
      repeatFrom.setUTCMonth(repeatFrom.getUTCMonth() - STATS_PERIODS.repeatMonths);
      const upcomingTo = zonedTimeToUtc(
        addDays(today, STATS_PERIODS.upcomingDays + 1),
        0,
        timezone,
      );

      const [visits, services, perCustomer, upcoming] = await Promise.all([
        prisma.appointment.findMany({
          where: {
            status: "COMPLETED",
            startsAt: { gte: zonedTimeToUtc(firstWeek, 0, timezone), lte: now },
          },
          select: { startsAt: true },
        }),
        prisma.appointment.groupBy({
          by: ["serviceName"],
          where: { status: { not: "CANCELLED" }, startsAt: { gte: servicesFrom, lte: now } },
          _count: { _all: true },
        }),
        prisma.appointment.groupBy({
          by: ["customerId"],
          where: { status: "COMPLETED", startsAt: { gte: repeatFrom, lte: now } },
          _count: { _all: true },
        }),
        prisma.appointment.count({
          where: {
            status: { in: ["PENDING", "CONFIRMED"] },
            startsAt: { gt: now, lt: upcomingTo },
          },
        }),
      ]);

      return {
        upcoming,
        weeks: visitsByWeek(
          visits.map((visit) => visit.startsAt),
          today,
          timezone,
          STATS_PERIODS.weeks,
        ),
        services: serviceDistribution(
          services.map((row) => ({ name: row.serviceName, count: row._count._all })),
        ),
        repeat: repeatCustomers(perCustomer.map((row) => row._count._all)),
      };
    },
  };
}

export type StatsOverview = Awaited<
  ReturnType<ReturnType<typeof createStatsRepository>["overview"]>
>;
