import { randomUUID } from "node:crypto";

import { afterAll, beforeAll, beforeEach, describe, expect, it } from "vitest";

import { createPrismaClient } from "@/lib/server/db";
import { createAccountRepository } from "@/modules/account/account-repository";
import { runDailyMaintenance } from "@/modules/maintenance/maintenance-service";

import { getTestDatabaseUrl } from "./test-database";

const prisma = createPrismaClient(getTestDatabaseUrl(), 4);
const accounts = createAccountRepository(prisma);
const NOW = new Date();
const DAY = 86_400_000;
const daysAgo = (days: number) => new Date(NOW.getTime() - days * DAY);
/** Huella SHA-256 de prueba (la base exige 64 caracteres hexadecimales). */
const hex = (char: string) => char.repeat(64);

let service: { id: string; name: string; durationMinutes: number; priceCents: number };
let professionalId: string;

const truncate = () =>
  prisma.$executeRawUnsafe(
    'TRUNCATE "appointments", "customers", "consent_records", "contact_messages", "customer_login_codes", "customer_sessions" CASCADE',
  );

beforeAll(async () => {
  const found = await prisma.service.findFirstOrThrow({
    where: { professionals: { some: {} } },
    include: { professionals: true },
  });
  service = found;
  professionalId = found.professionals[0]!.professionalId;
});

beforeEach(truncate);

afterAll(async () => {
  await truncate();
  await prisma.$disconnect();
});

async function customerWithVisit(email: string, visitDaysAgo: number, clubJoinedAt?: Date) {
  const customer = await prisma.customer.create({
    data: {
      email,
      firstName: "Lucía",
      lastName: "Martín",
      phone: "600111222",
      clubJoinedAt,
      createdAt: daysAgo(500),
    },
  });
  const startsAt = daysAgo(visitDaysAgo);
  await prisma.appointment.create({
    data: {
      customerId: customer.id,
      professionalId,
      serviceId: service.id,
      startsAt,
      endsAt: new Date(startsAt.getTime() + service.durationMinutes * 60_000),
      status: "COMPLETED",
      serviceName: service.name,
      priceCents: service.priceCents,
      priceFrom: false,
      durationMinutes: service.durationMinutes,
      notes: "Pelo largo",
      idempotencyKey: randomUUID(),
    },
  });
  return customer;
}

describe("tarea diaria de mantenimiento (base de datos real)", () => {
  it("borra los mensajes de contacto de más de 12 meses y conserva los recientes", async () => {
    const base = { name: "Ana", email: "ana@correo.es", topic: "otro" as const, message: "Hola" };
    await prisma.contactMessage.create({
      data: { ...base, dedupeKey: hex("a"), createdAt: daysAgo(400) },
    });
    await prisma.contactMessage.create({
      data: { ...base, dedupeKey: hex("b"), createdAt: daysAgo(30) },
    });

    const report = await runDailyMaintenance(prisma, accounts, NOW);

    expect(report.contactMessagesDeleted).toBe(1);
    expect(await prisma.contactMessage.count()).toBe(1);
  });

  it("borra los códigos y sesiones caducados", async () => {
    const email = "ana@correo.es";
    await prisma.customerLoginCode.createMany({
      data: [
        { email, codeHash: hex("1"), createdAt: daysAgo(3), expiresAt: daysAgo(2) },
        { email, codeHash: hex("2"), expiresAt: new Date(NOW.getTime() + 600_000) },
      ],
    });
    await prisma.customerSession.createMany({
      data: [
        { email, tokenHash: hex("3"), createdAt: daysAgo(31), expiresAt: daysAgo(1) },
        { email, tokenHash: hex("4"), expiresAt: new Date(NOW.getTime() + DAY) },
      ],
    });

    const report = await runDailyMaintenance(prisma, accounts, NOW);

    expect(report).toMatchObject({ loginCodesDeleted: 1, sessionsDeleted: 1 });
    expect(await prisma.customerLoginCode.count()).toBe(1);
    expect(await prisma.customerSession.count()).toBe(1);
  });

  it("anonimiza a quien no tiene citas en 12 meses, salvo a los miembros del club", async () => {
    const stale = await customerWithVisit("antigua@correo.es", 400);
    const recent = await customerWithVisit("reciente@correo.es", 60);
    const member = await customerWithVisit("club@correo.es", 400, daysAgo(450));

    const report = await runDailyMaintenance(prisma, accounts, NOW);

    expect(report.customersAnonymized).toBe(1);
    const after = await prisma.customer.findUniqueOrThrow({ where: { id: stale.id } });
    expect(after.anonymizedAt).not.toBeNull();
    expect(after.email).not.toContain("antigua");
    // La cita se conserva para estadísticas, sin observaciones.
    const visit = await prisma.appointment.findFirstOrThrow({ where: { customerId: stale.id } });
    expect(visit.notes).toBeNull();
    for (const kept of [recent, member]) {
      const row = await prisma.customer.findUniqueOrThrow({ where: { id: kept.id } });
      expect(row.anonymizedAt).toBeNull();
    }

    // Repetir la tarea no vuelve a tocar a nadie.
    expect((await runDailyMaintenance(prisma, accounts, NOW)).customersAnonymized).toBe(0);
  });
});
