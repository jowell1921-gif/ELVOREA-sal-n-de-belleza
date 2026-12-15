import type { PrismaClient } from "@/generated/prisma/client";
import { addDays, zonedTimeToUtc, type LocalDate } from "@/modules/booking/zoned-time";

import type { SettingsInput } from "./settings-admin-schemas";

/** Configuración, horario comercial y cierres (Fase 8, E-030). Sin permisos. */
export function createSettingsAdminRepository(prisma: PrismaClient, timezone: string) {
  const asDbDate = (date: LocalDate) => new Date(`${date}T00:00:00Z`);

  return {
    async getSettings() {
      return prisma.salonSettings.findUnique({ where: { id: 1 } });
    },

    async updateSettings(input: SettingsInput) {
      await prisma.salonSettings.update({ where: { id: 1 }, data: input });
    },

    async businessHours() {
      return prisma.businessHours.findMany({ orderBy: [{ weekday: "asc" }, { opensAt: "asc" }] });
    },

    async replaceBusinessHours(ranges: { weekday: number; startsAt: number; endsAt: number }[]) {
      await prisma.$transaction([
        prisma.businessHours.deleteMany(),
        prisma.businessHours.createMany({
          data: ranges.map((range) => ({
            weekday: range.weekday,
            opensAt: range.startsAt,
            closesAt: range.endsAt,
          })),
        }),
      ]);
    },

    async upcomingClosures(today: LocalDate) {
      return prisma.closureDay.findMany({
        where: { date: { gte: asDbDate(today) } },
        orderBy: { date: "asc" },
      });
    },

    /** Crea el cierre; devuelve false si ese día ya estaba cerrado. */
    async addClosure(date: LocalDate, reason: string | null) {
      const existing = await prisma.closureDay.findUnique({ where: { date: asDbDate(date) } });
      if (existing) return false;
      await prisma.closureDay.create({ data: { date: asDbDate(date), reason } });
      return true;
    },

    async deleteClosure(id: string) {
      const { count } = await prisma.closureDay.deleteMany({ where: { id } });
      return count > 0;
    },

    /** Citas activas de ese día (en la hora del salón), para avisar al cerrar. */
    async activeAppointmentsOn(date: LocalDate) {
      return prisma.appointment.count({
        where: {
          status: { in: ["PENDING", "CONFIRMED"] },
          startsAt: {
            gte: zonedTimeToUtc(date, 0, timezone),
            lt: zonedTimeToUtc(addDays(date, 1), 0, timezone),
          },
        },
      });
    },
  };
}
