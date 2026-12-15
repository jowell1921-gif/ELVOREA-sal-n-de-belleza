import type { PrismaClient } from "@/generated/prisma/client";
import { addDays, zonedTimeToUtc, type LocalDate } from "@/modules/booking/zoned-time";

import { slugify, timeToMinutes, uniqueSlug } from "../form-helpers";
import type { DeleteResult } from "../catalog/catalog-admin-repository";
import type { ProfessionalInput } from "./team-admin-schemas";

/** Equipo en el panel (Fase 8, E-030). Sin permisos (los aplican las acciones). */
export function createTeamAdminRepository(prisma: PrismaClient, timezone: string) {
  return {
    async list(now: Date) {
      return prisma.professional.findMany({
        orderBy: [{ sortOrder: "asc" }, { name: "asc" }],
        include: {
          _count: {
            select: {
              services: true,
              appointments: {
                where: { startsAt: { gt: now }, status: { in: ["PENDING", "CONFIRMED"] } },
              },
            },
          },
        },
      });
    },

    async get(id: string, now: Date) {
      return prisma.professional.findUnique({
        where: { id },
        include: {
          services: { select: { serviceId: true } },
          schedules: { orderBy: [{ weekday: "asc" }, { startsAt: "asc" }] },
          timeOff: { where: { endsAt: { gt: now } }, orderBy: { startsAt: "asc" } },
          _count: { select: { appointments: true } },
        },
      });
    },

    async serviceOptions() {
      return prisma.service.findMany({
        orderBy: [{ category: { sortOrder: "asc" } }, { sortOrder: "asc" }, { name: "asc" }],
        select: { id: true, name: true, active: true, category: { select: { name: true } } },
      });
    },

    /** Citas activas futuras (para avisar al desactivar o al añadir una ausencia). */
    async upcomingActive(professionalId: string, from: Date, to?: Date) {
      return prisma.appointment.count({
        where: {
          professionalId,
          status: { in: ["PENDING", "CONFIRMED"] },
          startsAt: { gte: from, ...(to ? { lt: to } : {}) },
        },
      });
    },

    async create(
      { serviceIds, ...input }: ProfessionalInput,
      defaultSchedule: { weekday: number; startsAt: number; endsAt: number }[],
    ) {
      const taken = new Set(
        (await prisma.professional.findMany({ select: { slug: true } })).map((row) => row.slug),
      );
      return prisma.professional.create({
        data: {
          ...input,
          slug: uniqueSlug(slugify(input.name), taken),
          services: { create: serviceIds.map((serviceId) => ({ serviceId })) },
          // Empieza con el horario comercial completo; se ajusta en su ficha.
          schedules: { create: defaultSchedule },
        },
        select: { id: true },
      });
    },

    async update(id: string, { serviceIds, ...input }: ProfessionalInput) {
      await prisma.$transaction(async (tx) => {
        await tx.professionalService.deleteMany({ where: { professionalId: id } });
        await tx.professional.update({
          where: { id },
          data: { ...input, services: { create: serviceIds.map((serviceId) => ({ serviceId })) } },
        });
      });
    },

    async replaceSchedule(
      professionalId: string,
      ranges: { weekday: number; startsAt: number; endsAt: number }[],
    ) {
      await prisma.$transaction([
        prisma.professionalSchedule.deleteMany({ where: { professionalId } }),
        prisma.professionalSchedule.createMany({
          data: ranges.map((range) => ({ professionalId, ...range })),
        }),
      ]);
    },

    /** Convierte la ausencia (fechas y horas del salón) en instantes UTC y la guarda. */
    async addTimeOff(
      professionalId: string,
      input: {
        startDate: LocalDate;
        endDate: LocalDate;
        allDay: boolean;
        startTime?: string | undefined;
        endTime?: string | undefined;
        reason: string | null;
      },
    ) {
      const startsAt = input.allDay
        ? zonedTimeToUtc(input.startDate, 0, timezone)
        : zonedTimeToUtc(input.startDate, timeToMinutes(input.startTime!)!, timezone);
      const endsAt = input.allDay
        ? zonedTimeToUtc(addDays(input.endDate, 1), 0, timezone)
        : zonedTimeToUtc(input.endDate, timeToMinutes(input.endTime!)!, timezone);
      await prisma.timeOff.create({
        data: { professionalId, startsAt, endsAt, reason: input.reason },
      });
      return { startsAt, endsAt };
    },

    async deleteTimeOff(professionalId: string, timeOffId: string) {
      const { count } = await prisma.timeOff.deleteMany({
        where: { id: timeOffId, professionalId },
      });
      return count > 0;
    },

    /** Solo si nunca ha tenido citas (con citas, se desactiva). */
    async delete(id: string): Promise<DeleteResult> {
      const person = await prisma.professional.findUnique({
        where: { id },
        select: { _count: { select: { appointments: true } }, adminUser: { select: { id: true } } },
      });
      if (!person) return { ok: false, reason: "notFound" };
      if (person._count.appointments > 0 || person.adminUser) return { ok: false, reason: "inUse" };
      await prisma.professional.delete({ where: { id } });
      return { ok: true };
    },

    async businessHours() {
      return prisma.businessHours.findMany({
        select: { weekday: true, opensAt: true, closesAt: true },
        orderBy: [{ weekday: "asc" }, { opensAt: "asc" }],
      });
    },
  };
}
