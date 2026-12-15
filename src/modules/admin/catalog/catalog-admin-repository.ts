import type { PrismaClient } from "@/generated/prisma/client";

import { slugify, uniqueSlug } from "../form-helpers";
import type { CategoryInput, ServiceInput } from "./catalog-admin-schemas";

/**
 * Carta en el panel (Fase 8, E-030). Sin permisos (los aplican las acciones). Reglas (D2): lo que
 * tiene citas no se borra, se desactiva; las citas guardan su propia copia de nombre, precio y
 * duración (D3), así que editar la carta no reescribe el historial.
 */
export type DeleteResult = { ok: true } | { ok: false; reason: "inUse" | "notFound" };

export function createCatalogAdminRepository(prisma: PrismaClient) {
  async function takenSlugs(model: "category" | "service") {
    const rows =
      model === "category"
        ? await prisma.serviceCategory.findMany({ select: { slug: true } })
        : await prisma.service.findMany({ select: { slug: true } });
    return new Set(rows.map((row) => row.slug));
  }

  return {
    async listCategories() {
      return prisma.serviceCategory.findMany({
        orderBy: [{ sortOrder: "asc" }, { name: "asc" }],
        include: {
          services: {
            orderBy: [{ sortOrder: "asc" }, { name: "asc" }],
            include: {
              professionals: { select: { professional: { select: { name: true, active: true } } } },
              _count: { select: { appointments: true } },
            },
          },
        },
      });
    },

    async categoryOptions() {
      return prisma.serviceCategory.findMany({
        orderBy: [{ sortOrder: "asc" }, { name: "asc" }],
        select: { id: true, name: true, active: true },
      });
    },

    async professionalOptions() {
      return prisma.professional.findMany({
        orderBy: [{ sortOrder: "asc" }, { name: "asc" }],
        select: { id: true, name: true, specialty: true, active: true },
      });
    },

    async getCategory(id: string) {
      return prisma.serviceCategory.findUnique({
        where: { id },
        include: { _count: { select: { services: true } } },
      });
    },

    async getService(id: string) {
      return prisma.service.findUnique({
        where: { id },
        include: {
          category: { select: { name: true, slug: true } },
          professionals: { select: { professionalId: true } },
          _count: { select: { appointments: true } },
        },
      });
    },

    async createCategory(input: CategoryInput) {
      const slug = uniqueSlug(slugify(input.name), await takenSlugs("category"));
      return prisma.serviceCategory.create({ data: { ...input, slug }, select: { id: true } });
    },

    async updateCategory(id: string, input: CategoryInput) {
      return prisma.serviceCategory.update({ where: { id }, data: input, select: { slug: true } });
    },

    /** Solo si no tiene servicios (con servicios, se desactiva). */
    async deleteCategory(id: string): Promise<DeleteResult> {
      const category = await prisma.serviceCategory.findUnique({
        where: { id },
        select: { _count: { select: { services: true } } },
      });
      if (!category) return { ok: false, reason: "notFound" };
      if (category._count.services > 0) return { ok: false, reason: "inUse" };
      await prisma.serviceCategory.delete({ where: { id } });
      return { ok: true };
    },

    async createService({ professionalIds, ...input }: ServiceInput) {
      const slug = uniqueSlug(slugify(input.name), await takenSlugs("service"));
      return prisma.service.create({
        data: {
          ...input,
          slug,
          professionals: { create: professionalIds.map((professionalId) => ({ professionalId })) },
        },
        select: { id: true, slug: true },
      });
    },

    async updateService(id: string, { professionalIds, ...input }: ServiceInput) {
      return prisma.$transaction(async (tx) => {
        await tx.professionalService.deleteMany({ where: { serviceId: id } });
        return tx.service.update({
          where: { id },
          data: {
            ...input,
            professionals: {
              create: professionalIds.map((professionalId) => ({ professionalId })),
            },
          },
          select: { slug: true },
        });
      });
    },

    /** Solo si nunca se ha reservado (con citas, se desactiva para conservar el historial). */
    async deleteService(id: string): Promise<DeleteResult> {
      const service = await prisma.service.findUnique({
        where: { id },
        select: { _count: { select: { appointments: true } } },
      });
      if (!service) return { ok: false, reason: "notFound" };
      if (service._count.appointments > 0) return { ok: false, reason: "inUse" };
      await prisma.service.delete({ where: { id } });
      return { ok: true };
    },
  };
}
