import type { PrismaClient } from "@/generated/prisma/client";

export interface StoredLoginCode {
  id: string;
  codeHash: string;
  attempts: number;
  expiresAt: Date;
}

export interface CustomerAuthRepository {
  /** Fecha del último código pedido para el correo (para el tiempo de espera entre envíos). */
  lastCodeCreatedAt(email: string): Promise<Date | null>;
  /** Anula los códigos pendientes del correo y guarda uno nuevo. */
  replaceCode(data: { email: string; codeHash: string; expiresAt: Date }): Promise<void>;
  /** Código vigente (sin usar y sin caducar) más reciente del correo. */
  findActiveCode(email: string, now: Date): Promise<StoredLoginCode | null>;
  incrementAttempts(id: string): Promise<void>;
  /** Marca el código como usado. `false` si otra petición lo usó antes (carrera). */
  consumeCode(id: string, now: Date): Promise<boolean>;
  createSession(data: { email: string; tokenHash: string; expiresAt: Date }): Promise<void>;
  findSession(tokenHash: string, now: Date): Promise<{ id: string; email: string } | null>;
  deleteSession(tokenHash: string): Promise<void>;
  findCustomerProfile(
    email: string,
  ): Promise<{ firstName: string; lastName: string; phone: string } | null>;
}

export function createPrismaCustomerAuthRepository(prisma: PrismaClient): CustomerAuthRepository {
  return {
    async lastCodeCreatedAt(email) {
      const found = await prisma.customerLoginCode.findFirst({
        where: { email },
        orderBy: { createdAt: "desc" },
        select: { createdAt: true },
      });
      return found?.createdAt ?? null;
    },

    async replaceCode({ email, codeHash, expiresAt }) {
      await prisma.$transaction([
        prisma.customerLoginCode.updateMany({
          where: { email, consumedAt: null },
          data: { consumedAt: new Date() },
        }),
        prisma.customerLoginCode.create({ data: { email, codeHash, expiresAt } }),
      ]);
    },

    async findActiveCode(email, now) {
      return prisma.customerLoginCode.findFirst({
        where: { email, consumedAt: null, expiresAt: { gt: now } },
        orderBy: { createdAt: "desc" },
        select: { id: true, codeHash: true, attempts: true, expiresAt: true },
      });
    },

    async incrementAttempts(id) {
      await prisma.customerLoginCode.update({
        where: { id },
        data: { attempts: { increment: 1 } },
      });
    },

    async consumeCode(id, now) {
      const result = await prisma.customerLoginCode.updateMany({
        where: { id, consumedAt: null },
        data: { consumedAt: now },
      });
      return result.count === 1;
    },

    async createSession(data) {
      await prisma.customerSession.create({ data });
    },

    async findSession(tokenHash, now) {
      return prisma.customerSession.findFirst({
        where: { tokenHash, expiresAt: { gt: now } },
        select: { id: true, email: true },
      });
    },

    async deleteSession(tokenHash) {
      await prisma.customerSession.deleteMany({ where: { tokenHash } });
    },

    async findCustomerProfile(email) {
      return prisma.customer.findFirst({
        where: { email, anonymizedAt: null },
        select: { firstName: true, lastName: true, phone: true },
      });
    },
  };
}
