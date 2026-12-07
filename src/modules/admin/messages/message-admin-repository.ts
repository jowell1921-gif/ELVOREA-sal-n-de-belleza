import type { Prisma, PrismaClient } from "@/generated/prisma/client";

import {
  MESSAGES_PAGE_SIZE,
  type ContactStatusValue,
  type MessageFilters,
} from "./message-admin-schemas";

/** Consultas de la bandeja de mensajes del panel. Sin lógica de permisos (la aplican las acciones). */
export function createMessageAdminRepository(prisma: PrismaClient) {
  const where = ({ status, search }: MessageFilters): Prisma.ContactMessageWhereInput => ({
    ...(status ? { status } : {}),
    ...(search
      ? {
          OR: [
            { name: { contains: search, mode: "insensitive" } },
            { email: { contains: search, mode: "insensitive" } },
            { message: { contains: search, mode: "insensitive" } },
          ],
        }
      : {}),
  });

  return {
    async list(filters: MessageFilters) {
      const [items, total] = await prisma.$transaction([
        prisma.contactMessage.findMany({
          where: where(filters),
          orderBy: { createdAt: "desc" },
          skip: (filters.page - 1) * MESSAGES_PAGE_SIZE,
          take: MESSAGES_PAGE_SIZE,
          select: {
            id: true,
            name: true,
            email: true,
            topic: true,
            status: true,
            message: true,
            createdAt: true,
          },
        }),
        prisma.contactMessage.count({ where: where(filters) }),
      ]);
      return { items, total, pages: Math.max(1, Math.ceil(total / MESSAGES_PAGE_SIZE)) };
    },

    /** Número de mensajes por estado (para las pestañas de la bandeja). */
    async countByStatus(): Promise<Record<ContactStatusValue, number>> {
      const groups = await prisma.contactMessage.groupBy({
        by: ["status"],
        _count: { _all: true },
      });
      const counts = { NEW: 0, READ: 0, ANSWERED: 0, ARCHIVED: 0 };
      for (const group of groups) counts[group.status] = group._count._all;
      return counts;
    },

    async get(id: string) {
      return prisma.contactMessage.findUnique({
        where: { id },
        include: {
          consents: { select: { policyVersion: true, createdAt: true } },
          updatedBy: { select: { email: true } },
        },
      });
    },

    /** Abrir un mensaje nuevo lo marca como leído. */
    async markReadIfNew(id: string, adminId: string) {
      await prisma.contactMessage.updateMany({
        where: { id, status: "NEW" },
        data: { status: "READ", updatedById: adminId },
      });
    },

    async updateStatus(id: string, status: ContactStatusValue, adminId: string) {
      const result = await prisma.contactMessage.updateMany({
        where: { id },
        data: { status, updatedById: adminId },
      });
      return result.count === 1;
    },

    /** Supresión definitiva (RGPD): borra el mensaje y, en cascada, su prueba de consentimiento. */
    async delete(id: string) {
      const result = await prisma.contactMessage.deleteMany({ where: { id } });
      return result.count === 1;
    },
  };
}

export type MessageAdminRepository = ReturnType<typeof createMessageAdminRepository>;
