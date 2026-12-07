import type { PrismaClient } from "@/generated/prisma/client";
import type { ClubTierCode } from "@/content/club";

import { addMonths, computeMembership, type MembershipStatus } from "./membership";

export type BenefitStatus = "DRAFT" | "APPROVED";

export interface ClubBenefit {
  id: string;
  tierCode: ClubTierCode;
  title: string;
  description: string;
  status: BenefitStatus;
  sortOrder: number;
}

export interface ClubTier {
  code: ClubTierCode;
  name: string;
  description: string;
  minVisits: number;
  sortOrder: number;
  benefits: ClubBenefit[];
}

export interface ClubProgram {
  windowMonths: number;
  active: boolean;
  /** En el orden del programa (Essential → VIP). */
  tiers: ClubTier[];
}

export type ClubMembership = MembershipStatus<ClubTierCode>;

export interface ClubRepository {
  /** Programa con sus niveles. `approvedOnly`: lo que se publica en la web (D4). */
  getProgram(options: { approvedOnly: boolean }): Promise<ClubProgram | null>;
  /** Inicio de las citas completadas del cliente dentro de la ventana que acaba en `now`. */
  completedVisits(customerId: string, windowMonths: number, now: Date): Promise<Date[]>;
  updateProgram(data: { windowMonths: number; active: boolean }): Promise<void>;
  updateTier(
    code: ClubTierCode,
    data: { name: string; description: string; minVisits: number },
  ): Promise<void>;
  createBenefit(data: {
    tierCode: ClubTierCode;
    title: string;
    description: string;
  }): Promise<void>;
  updateBenefit(
    id: string,
    data: { title: string; description: string; status: BenefitStatus },
  ): Promise<boolean>;
  deleteBenefit(id: string): Promise<boolean>;
}

/** Nivel de un cliente según el programa (los umbrales vienen de la base de datos). */
export function membershipFor(program: ClubProgram, visits: Date[], now: Date): ClubMembership {
  return computeMembership({
    tiers: program.tiers,
    windowMonths: program.windowMonths,
    completedVisits: visits,
    now,
  });
}

export function createClubRepository(prisma: PrismaClient): ClubRepository {
  return {
    async getProgram({ approvedOnly }) {
      const [program, tiers] = await Promise.all([
        prisma.membershipProgram.findUnique({ where: { id: 1 } }),
        prisma.membershipTier.findMany({
          orderBy: { sortOrder: "asc" },
          include: {
            benefits: {
              where: approvedOnly ? { status: "APPROVED" } : {},
              orderBy: [{ sortOrder: "asc" }, { createdAt: "asc" }],
            },
          },
        }),
      ]);
      if (!program || tiers.length === 0) return null;
      return {
        windowMonths: program.windowMonths,
        active: program.active,
        tiers: tiers.map((tier) => ({
          code: tier.code,
          name: tier.name,
          description: tier.description,
          minVisits: tier.minVisits,
          sortOrder: tier.sortOrder,
          benefits: tier.benefits.map((benefit) => ({
            id: benefit.id,
            tierCode: benefit.tierCode,
            title: benefit.title,
            description: benefit.description,
            status: benefit.status,
            sortOrder: benefit.sortOrder,
          })),
        })),
      };
    },

    async completedVisits(customerId, windowMonths, now) {
      const rows = await prisma.appointment.findMany({
        where: {
          customerId,
          status: "COMPLETED",
          startsAt: { gt: addMonths(now, -windowMonths), lte: now },
        },
        select: { startsAt: true },
      });
      return rows.map((row) => row.startsAt);
    },

    async updateProgram(data) {
      await prisma.membershipProgram.update({ where: { id: 1 }, data });
    },

    async updateTier(code, data) {
      await prisma.membershipTier.update({ where: { code }, data });
    },

    async createBenefit(data) {
      const last = await prisma.benefit.aggregate({
        where: { tierCode: data.tierCode },
        _max: { sortOrder: true },
      });
      await prisma.benefit.create({
        data: { ...data, status: "DRAFT", sortOrder: (last._max.sortOrder ?? -1) + 1 },
      });
    },

    async updateBenefit(id, data) {
      const { count } = await prisma.benefit.updateMany({ where: { id }, data });
      return count === 1;
    },

    async deleteBenefit(id) {
      const { count } = await prisma.benefit.deleteMany({ where: { id } });
      return count === 1;
    },
  };
}
