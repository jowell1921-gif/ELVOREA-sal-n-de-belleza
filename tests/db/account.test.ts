import { randomUUID } from "node:crypto";

import { afterAll, beforeAll, beforeEach, describe, expect, it } from "vitest";

import { createPrismaClient } from "@/lib/server/db";
import { createAccountRepository } from "@/modules/account/account-repository";
import { createClubRepository, membershipFor } from "@/modules/club/club-repository";

import { getTestDatabaseUrl } from "./test-database";

const prisma = createPrismaClient(getTestDatabaseUrl(), 4);
const account = createAccountRepository(prisma);
const club = createClubRepository(prisma);
const EMAIL = "lucia@correo.es";
const HOUR = 3_600_000;
const NOW = new Date();

let service: { id: string; name: string; durationMinutes: number; priceCents: number };
let professionalId: string;

const truncate = () =>
  prisma.$executeRawUnsafe(
    'TRUNCATE "appointments", "customers", "consent_records", "customer_login_codes", "customer_sessions" CASCADE',
  );

beforeAll(async () => {
  const found = await prisma.service.findFirstOrThrow({
    where: { professionals: { some: {} } },
    include: { professionals: true },
    orderBy: { sortOrder: "asc" },
  });
  service = found;
  professionalId = found.professionals[0]!.professionalId;
});

beforeEach(truncate);

afterAll(async () => {
  await truncate();
  await prisma.$disconnect();
});

async function customer(overrides: { clubJoinedAt?: Date } = {}) {
  return prisma.customer.create({
    data: {
      email: EMAIL,
      firstName: "Lucía",
      lastName: "Martín",
      phone: "600111222",
      ...overrides,
    },
  });
}

/** Cita del cliente que empieza `offsetHours` horas desde ahora (negativo = pasada). */
async function appointment(
  customerId: string,
  offsetHours: number,
  status: "PENDING" | "CONFIRMED" | "COMPLETED" | "CANCELLED" = "PENDING",
) {
  const startsAt = new Date(NOW.getTime() + offsetHours * HOUR);
  return prisma.appointment.create({
    data: {
      customerId,
      professionalId,
      serviceId: service.id,
      startsAt,
      endsAt: new Date(startsAt.getTime() + service.durationMinutes * 60_000),
      status,
      serviceName: service.name,
      priceCents: service.priceCents,
      priceFrom: false,
      durationMinutes: service.durationMinutes,
      notes: "Pelo largo",
      idempotencyKey: randomUUID(),
    },
  });
}

describe("Mi cuenta (base de datos real)", () => {
  it("el resumen separa próximas citas e historial completado; sin ficha devuelve null", async () => {
    expect(await account.getOverview(EMAIL, NOW)).toBeNull();
    const { id } = await customer();
    await appointment(id, 72);
    await appointment(id, -500, "COMPLETED");
    await appointment(id, -300, "CANCELLED");

    const overview = await account.getOverview(EMAIL, NOW);
    expect(overview?.upcoming).toHaveLength(1);
    expect(overview?.history).toHaveLength(1);
    expect(overview?.history[0]?.status).toBe("COMPLETED");
  });

  it("anula solo citas propias, activas y con la antelación mínima, y deja constancia", async () => {
    const { id } = await customer();
    const later = await appointment(id, 72);
    const soon = await appointment(id, 3, "CONFIRMED");
    const other = await prisma.customer.create({
      data: { email: "otra@correo.es", firstName: "O", lastName: "T", phone: "600" },
    });
    const foreign = await appointment(other.id, 96);

    const cancel = (appointmentId: string) =>
      account.cancelAppointment({ email: EMAIL, id: appointmentId, now: NOW, cutoffHours: 24 });

    expect((await cancel(foreign.id)).kind).toBe("notFound");
    expect((await cancel(soon.id)).kind).toBe("tooLate");
    expect((await cancel(later.id)).kind).toBe("cancelled");
    expect((await cancel(later.id)).kind).toBe("notActive");

    const history = await prisma.appointmentStatusChange.findMany({
      where: { appointmentId: later.id },
    });
    expect(history).toMatchObject([
      { fromStatus: "PENDING", toStatus: "CANCELLED", adminUserId: null },
    ]);
  });

  it("unirse al club registra el consentimiento una sola vez; salir lo desactiva", async () => {
    await customer();
    const consent = { policyVersion: "test", ipHash: null };
    expect(await account.joinClub(EMAIL, consent)).toBe(true);
    expect(await account.joinClub(EMAIL, consent)).toBe(true);
    expect(await prisma.consentRecord.count({ where: { purpose: "CLUB_MEMBERSHIP" } })).toBe(1);

    expect(await account.leaveClub(EMAIL)).toBe(true);
    const saved = await prisma.customer.findUniqueOrThrow({ where: { email: EMAIL } });
    expect(saved.clubJoinedAt).toBeNull();
    expect(await account.joinClub("nadie@correo.es", consent)).toBe(false);
  });

  it("actualiza los datos editables, incluida la fecha de nacimiento", async () => {
    await customer();
    await account.updateProfile(EMAIL, {
      firstName: "Lucía",
      lastName: "Martín Ruiz",
      phone: "611222333",
      birthDate: new Date("1990-05-17T00:00:00Z"),
    });
    const saved = await prisma.customer.findUniqueOrThrow({ where: { email: EMAIL } });
    expect(saved.lastName).toBe("Martín Ruiz");
    expect(saved.birthDate?.toISOString().slice(0, 10)).toBe("1990-05-17");
  });

  it("eliminar la cuenta anula las futuras, anonimiza la ficha y cierra las sesiones", async () => {
    const { id } = await customer({ clubJoinedAt: NOW });
    const future = await appointment(id, 72, "CONFIRMED");
    const past = await appointment(id, -100, "COMPLETED");
    await prisma.consentRecord.create({
      data: { purpose: "CLUB_MEMBERSHIP", customerId: id, policyVersion: "test" },
    });
    await prisma.customerSession.create({
      data: { tokenHash: "a".repeat(64), email: EMAIL, expiresAt: new Date(NOW.getTime() + HOUR) },
    });

    expect(await account.deleteAccount(EMAIL, NOW)).toBe(true);

    const saved = await prisma.customer.findUniqueOrThrow({ where: { id } });
    expect(saved).toMatchObject({
      firstName: "Cliente",
      phone: "",
      clubJoinedAt: null,
      birthDate: null,
    });
    expect(saved.email).toBe(`eliminado-${id}@anonimo.invalid`);
    expect(saved.anonymizedAt).not.toBeNull();
    expect((await prisma.appointment.findUniqueOrThrow({ where: { id: future.id } })).status).toBe(
      "CANCELLED",
    );
    const kept = await prisma.appointment.findUniqueOrThrow({ where: { id: past.id } });
    expect(kept).toMatchObject({ status: "COMPLETED", notes: null });
    expect(await prisma.customerSession.count({ where: { email: EMAIL } })).toBe(0);
    expect(await prisma.consentRecord.count({ where: { customerId: id } })).toBe(0);
    expect(await account.getOverview(EMAIL, NOW)).toBeNull();
  });
});

describe("Beauty Club (base de datos real)", () => {
  it("el seed crea los tres niveles y solo publica beneficios aprobados", async () => {
    const all = await club.getProgram({ approvedOnly: false });
    expect(all?.tiers.map((tier) => tier.code)).toEqual(["ESSENTIAL", "PREMIUM", "VIP"]);
    const draft = all!.tiers[0]!.benefits[0]!;

    const before = await club.getProgram({ approvedOnly: true });
    const publishedBefore = before!.tiers[0]!.benefits.length;
    await club.updateBenefit(draft.id, { ...draft, status: "APPROVED" });
    const after = await club.getProgram({ approvedOnly: true });
    expect(after!.tiers[0]!.benefits).toHaveLength(publishedBefore + 1);
    await club.updateBenefit(draft.id, { ...draft, status: draft.status });
  });

  it("cuenta solo las visitas completadas dentro de la ventana", async () => {
    const { id } = await customer({ clubJoinedAt: NOW });
    for (const days of [10, 40, 80, 120]) await appointment(id, -days * 24, "COMPLETED");
    await appointment(id, -20 * 24, "CANCELLED");
    await appointment(id, -400 * 24, "COMPLETED");

    const program = (await club.getProgram({ approvedOnly: true }))!;
    const visits = await club.completedVisits(id, program.windowMonths, NOW);
    expect(visits).toHaveLength(4);
    expect(membershipFor(program, visits, NOW).tier?.code).toBe("PREMIUM");
  });

  it("crea y elimina beneficios en borrador al final de su nivel", async () => {
    await club.createBenefit({
      tierCode: "VIP",
      title: "Prueba",
      description: "Beneficio de prueba",
    });
    const created = await prisma.benefit.findFirstOrThrow({ where: { title: "Prueba" } });
    expect(created.status).toBe("DRAFT");
    expect(await club.deleteBenefit(created.id)).toBe(true);
    expect(await club.deleteBenefit(created.id)).toBe(false);
  });
});
