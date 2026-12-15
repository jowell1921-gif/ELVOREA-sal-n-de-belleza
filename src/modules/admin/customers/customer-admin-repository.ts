import type { Prisma, PrismaClient } from "@/generated/prisma/client";

/** Clientes en el panel (Fase 8, E-030). Sin permisos (los aplican páginas y acciones). */

export const CUSTOMERS_PAGE_SIZE = 25;

/** Filtro de búsqueda por nombre, apellidos, correo o teléfono (sin distinguir mayúsculas). */
export function customerSearchWhere(query: string): Prisma.CustomerWhereInput {
  const terms = query.trim().split(/\s+/).filter(Boolean).slice(0, 4);
  if (terms.length === 0) return { anonymizedAt: null };
  return {
    anonymizedAt: null,
    AND: terms.map((term) => {
      const digits = term.replace(/\D/g, "");
      return {
        OR: [
          { firstName: { contains: term, mode: "insensitive" } },
          { lastName: { contains: term, mode: "insensitive" } },
          { email: { contains: term.toLowerCase() } },
          ...(digits.length >= 3 ? [{ phone: { contains: digits } }] : []),
        ],
      };
    }),
  };
}

export function createCustomerAdminRepository(prisma: PrismaClient) {
  return {
    async search(query: string, page: number) {
      const where = customerSearchWhere(query);
      const [total, rows] = await Promise.all([
        prisma.customer.count({ where }),
        prisma.customer.findMany({
          where,
          orderBy: [{ createdAt: "desc" }],
          skip: (page - 1) * CUSTOMERS_PAGE_SIZE,
          take: CUSTOMERS_PAGE_SIZE,
          select: {
            id: true,
            firstName: true,
            lastName: true,
            email: true,
            phone: true,
            clubJoinedAt: true,
            _count: { select: { appointments: { where: { status: "COMPLETED" } } } },
          },
        }),
      ]);
      return { total, rows };
    },

    async get(id: string) {
      return prisma.customer.findUnique({
        where: { id },
        include: {
          appointments: {
            orderBy: { startsAt: "desc" },
            take: 100,
            select: {
              id: true,
              startsAt: true,
              status: true,
              serviceName: true,
              priceCents: true,
              priceFrom: true,
              professional: { select: { name: true } },
            },
          },
          consents: {
            orderBy: { createdAt: "desc" },
            select: { id: true, purpose: true, policyVersion: true, createdAt: true },
          },
        },
      });
    },
  };
}
