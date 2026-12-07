import type { Prisma, PrismaClient } from "@/generated/prisma/client";
import type { AppointmentStatusValue } from "@/modules/booking/appointment-status";
import { addDays, zonedTimeToUtc, type LocalDate } from "@/modules/booking/zoned-time";

import { APPOINTMENTS_PAGE_SIZE, type AppointmentFilters } from "./appointment-admin-schemas";

const LIST_SELECT = {
  id: true,
  startsAt: true,
  endsAt: true,
  status: true,
  serviceName: true,
  customer: { select: { firstName: true, lastName: true, email: true, phone: true } },
  professional: { select: { name: true } },
} as const;

/** Consultas de la agenda del panel. Sin permisos (los aplican las páginas y acciones). */
export function createAppointmentAdminRepository(prisma: PrismaClient, timezone: string) {
  const dayRange = (date: LocalDate) => ({
    gte: zonedTimeToUtc(date, 0, timezone),
    lt: zonedTimeToUtc(addDays(date, 1), 0, timezone),
  });

  function searchWhere(search: string): Prisma.AppointmentWhereInput {
    const digits = search.replace(/\D/g, "");
    return {
      customer: {
        OR: [
          { firstName: { contains: search, mode: "insensitive" } },
          { lastName: { contains: search, mode: "insensitive" } },
          { email: { contains: search, mode: "insensitive" } },
          ...(digits.length >= 3 ? [{ phone: { contains: digits } }] : []),
        ],
      },
    };
  }

  return {
    /** Agenda de un día en orden horario o, con búsqueda, coincidencias de cualquier fecha. */
    async list(filters: AppointmentFilters) {
      const where: Prisma.AppointmentWhereInput = {
        ...(filters.status ? { status: filters.status } : {}),
        ...(filters.search ? searchWhere(filters.search) : { startsAt: dayRange(filters.date) }),
      };
      const [items, total] = await prisma.$transaction([
        prisma.appointment.findMany({
          where,
          orderBy: { startsAt: filters.search ? "desc" : "asc" },
          skip: (filters.page - 1) * APPOINTMENTS_PAGE_SIZE,
          take: APPOINTMENTS_PAGE_SIZE,
          select: LIST_SELECT,
        }),
        prisma.appointment.count({ where }),
      ]);
      return { items, total, pages: Math.max(1, Math.ceil(total / APPOINTMENTS_PAGE_SIZE)) };
    },

    /** Cifras reales del resumen: citas activas de hoy y solicitudes pendientes futuras. */
    async dashboard(today: LocalDate, now: Date) {
      const [todayItems, pending] = await Promise.all([
        prisma.appointment.findMany({
          where: { startsAt: dayRange(today), status: { in: ["PENDING", "CONFIRMED"] } },
          orderBy: { startsAt: "asc" },
          select: LIST_SELECT,
        }),
        prisma.appointment.count({ where: { status: "PENDING", startsAt: { gt: now } } }),
      ]);
      return { todayItems, pending };
    },

    async get(id: string) {
      return prisma.appointment.findUnique({
        where: { id },
        include: {
          customer: {
            select: {
              id: true,
              clubJoinedAt: true,
              firstName: true,
              lastName: true,
              email: true,
              phone: true,
              anonymizedAt: true,
            },
          },
          professional: { select: { name: true } },
          statusChanges: {
            orderBy: { createdAt: "asc" },
            include: { adminUser: { select: { email: true } } },
          },
        },
      });
    },

    /**
     * Cambia el estado solo si sigue siendo el que vio quien lo cambia (dos personas del equipo a la
     * vez no se pisan) y deja constancia en el historial. `false` si otra persona lo cambió antes.
     */
    async changeStatus(input: {
      id: string;
      from: AppointmentStatusValue;
      to: AppointmentStatusValue;
      adminId: string;
      note?: string;
    }): Promise<boolean> {
      return prisma.$transaction(async (tx) => {
        const updated = await tx.appointment.updateMany({
          where: { id: input.id, status: input.from },
          data: { status: input.to },
        });
        if (updated.count !== 1) return false;
        await tx.appointmentStatusChange.create({
          data: {
            appointmentId: input.id,
            fromStatus: input.from,
            toStatus: input.to,
            adminUserId: input.adminId,
            ...(input.note ? { note: input.note } : {}),
          },
        });
        return true;
      });
    },
  };
}

export type AppointmentAdminRepository = ReturnType<typeof createAppointmentAdminRepository>;
