import { afterAll, beforeAll, beforeEach, describe, expect, it, vi } from "vitest";

import { createPrismaClient } from "@/lib/server/db";
import { sha256 } from "@/lib/server/hashing";
import { createMemoryRateLimiter } from "@/lib/server/rate-limit";
import { createAppointmentAdminRepository } from "@/modules/admin/appointments/appointment-admin-repository";
import {
  createPrismaBookingRepository,
  type NewBooking,
} from "@/modules/booking/booking-repository";
import { createBookingService } from "@/modules/booking/booking-service";
import { addDays, isoWeekday, toLocalDate, zonedTimeToUtc } from "@/modules/booking/zoned-time";
import { createPrismaCustomerAuthRepository } from "@/modules/customer-auth/customer-auth-repository";

import { getTestDatabaseUrl } from "./test-database";

const TZ = "Europe/Madrid";
const prisma = createPrismaClient(getTestDatabaseUrl(), 4);
const repository = createPrismaBookingRepository(prisma);
const admin = createAppointmentAdminRepository(prisma, TZ);

/** Un martes (el salón abre de 10:00 a 20:00) entre 3 y 9 días a partir de hoy. */
const today = toLocalDate(new Date(), TZ);
let DAY = addDays(today, 3);
while (isoWeekday(DAY) !== 2) DAY = addDays(DAY, 1);
const at = (minutes: number) => zonedTimeToUtc(DAY, minutes, TZ);

let service: {
  id: string;
  slug: string;
  name: string;
  professionals: { id: string; slug: string }[];
};

beforeAll(async () => {
  const found = await prisma.service.findFirstOrThrow({
    where: { durationMinutes: { lte: 60 }, professionals: { some: {} } },
    include: { professionals: { include: { professional: true } } },
    orderBy: { sortOrder: "asc" },
  });
  service = {
    id: found.id,
    slug: found.slug,
    name: found.name,
    professionals: found.professionals.map(({ professional }) => ({
      id: professional.id,
      slug: professional.slug,
    })),
  };
});

beforeEach(async () => {
  await prisma.$executeRawUnsafe(
    'TRUNCATE "appointments", "customers", "customer_login_codes", "customer_sessions", "admin_users" CASCADE',
  );
});

afterAll(async () => {
  // Los archivos comparten base de datos: se deja vacía para los siguientes.
  await prisma.$executeRawUnsafe(
    'TRUNCATE "appointments", "customers", "customer_login_codes", "customer_sessions", "admin_users" CASCADE',
  );
  await prisma.$disconnect();
});

function newBooking(overrides: {
  email?: string;
  professionalId?: string;
  start?: number;
  key?: string;
}): NewBooking {
  const start = overrides.start ?? 600;
  return {
    customer: {
      email: overrides.email ?? "ana@correo.es",
      firstName: "Ana",
      lastName: "López",
      phone: "600000000",
    },
    consent: { policyVersion: "test", ipHash: sha256("ip") },
    appointment: {
      serviceId: service.id,
      professionalId: overrides.professionalId ?? service.professionals[0]!.id,
      startsAt: at(start),
      endsAt: at(start + 60),
      serviceName: service.name,
      priceCents: 3000,
      priceFrom: false,
      durationMinutes: 60,
      idempotencyKey: overrides.key ?? crypto.randomUUID(),
    },
  };
}

describe("repositorio de reservas (PostgreSQL)", () => {
  it("crea cliente, cita pendiente, historial y consentimiento en una transacción", async () => {
    const result = await repository.create(newBooking({}));
    expect(result.kind).toBe("created");
    const stored = await prisma.appointment.findFirstOrThrow({
      include: { customer: { include: { consents: true } }, statusChanges: true },
    });
    expect(stored.status).toBe("PENDING");
    expect(stored.statusChanges).toMatchObject([{ fromStatus: null, toStatus: "PENDING" }]);
    expect(stored.customer.consents[0]).toMatchObject({
      purpose: "BOOKING",
      policyVersion: "test",
    });
  });

  it("dos reservas simultáneas del mismo hueco: una se crea y la otra recibe «ocupado»", async () => {
    const results = await Promise.all([
      repository.create(newBooking({ email: "a@correo.es" })),
      repository.create(newBooking({ email: "b@correo.es", start: 630 })),
    ]);
    expect(results.map((result) => result.kind).sort()).toEqual(["created", "slotTaken"]);
    expect(await prisma.appointment.count()).toBe(1);
  });

  it("una persona no puede tener dos citas a la vez, aunque sea con otro profesional", async () => {
    if (service.professionals.length < 2) return;
    await repository.create(newBooking({}));
    const second = await repository.create(
      newBooking({ professionalId: service.professionals[1]!.id, start: 630 }),
    );
    expect(second.kind).toBe("customerOverlap");
  });

  it("la misma clave de idempotencia no crea dos citas", async () => {
    const key = crypto.randomUUID();
    await repository.create(newBooking({ key }));
    expect((await repository.create(newBooking({ key, start: 900 }))).kind).toBe("duplicate");
    expect((await repository.findByIdempotencyKey(key))?.customerEmail).toBe("ana@correo.es");
  });

  it("la siguiente reserva actualiza los datos de la ficha del cliente", async () => {
    await repository.create(newBooking({}));
    const booking = newBooking({ start: 900 });
    booking.customer.phone = "611111111";
    await repository.create(booking);
    expect(await prisma.customer.count()).toBe(1);
    expect((await prisma.customer.findFirstOrThrow()).phone).toBe("611111111");
  });
});

describe("servicio de reservas con PostgreSQL", () => {
  const sent: string[] = [];
  const bookingService = createBookingService({
    repository,
    mailer: { send: async (email) => void sent.push(email.to) },
    salonEmail: "salon@example.com",
    adminAppointmentUrl: (id) => `http://localhost/admin/citas/${id}`,
    availabilityRateLimiter: createMemoryRateLimiter({
      name: "a",
      requests: 1000,
      windowSeconds: 60,
    }),
    bookingRateLimiter: createMemoryRateLimiter({ name: "b", requests: 1000, windowSeconds: 60 }),
    hashIp: (ip) => sha256(ip),
    reportError: vi.fn(),
  });

  it("la hora reservada desaparece de la disponibilidad de ese profesional", async () => {
    const professional = service.professionals[0]!.slug;
    const query = { service: service.slug, professional, from: DAY, days: "1" };
    const before = await bookingService.getAvailability({ query, ip: null });
    if (before.status !== "ok") throw new Error(before.status);
    expect(before.days[DAY]).toContain("10:00");

    const created = await bookingService.createBooking({
      body: {
        serviceSlug: service.slug,
        professionalSlug: professional,
        date: DAY,
        time: "10:00",
        firstName: "Ana",
        lastName: "López",
        phone: "600 000 000",
        privacy: true,
        idempotencyKey: crypto.randomUUID(),
      },
      sessionEmail: "ana@correo.es",
      ip: "203.0.113.7",
    });
    expect(created.status).toBe("created");
    expect(sent).toEqual(["ana@correo.es", "salon@example.com"]);

    const after = await bookingService.getAvailability({ query, ip: null });
    if (after.status !== "ok") throw new Error(after.status);
    expect(after.days[DAY]).not.toContain("10:00");
  });
});

describe("acceso de clientes (PostgreSQL)", () => {
  const auth = createPrismaCustomerAuthRepository(prisma);

  it("un código nuevo anula el anterior y solo se puede usar una vez", async () => {
    const now = new Date();
    const expiresAt = new Date(now.getTime() + 600_000);
    await auth.replaceCode({ email: "ana@correo.es", codeHash: sha256("1"), expiresAt });
    await auth.replaceCode({ email: "ana@correo.es", codeHash: sha256("2"), expiresAt });
    const active = await auth.findActiveCode("ana@correo.es", now);
    expect(active?.codeHash).toBe(sha256("2"));
    expect(await auth.consumeCode(active!.id, now)).toBe(true);
    expect(await auth.consumeCode(active!.id, now)).toBe(false);
    expect(await auth.findActiveCode("ana@correo.es", now)).toBeNull();
  });

  it("las sesiones caducadas no valen y la base de datos rechaza correos sin normalizar", async () => {
    const now = new Date();
    await auth.createSession({
      email: "ana@correo.es",
      tokenHash: sha256("t"),
      expiresAt: new Date(now.getTime() + 1000),
    });
    expect(await auth.findSession(sha256("t"), now)).toMatchObject({ email: "ana@correo.es" });
    expect(await auth.findSession(sha256("t"), new Date(now.getTime() + 2000))).toBeNull();
    await expect(
      auth.createSession({
        email: "Ana@Correo.es",
        tokenHash: sha256("u"),
        expiresAt: new Date(now.getTime() + 1000),
      }),
    ).rejects.toThrow();
  });
});

describe("agenda del panel (PostgreSQL)", () => {
  const ADMIN_ID = "6f1c2b9e-0d3a-4f5b-9c1e-2a7b8c9d0e1f";

  it("lista el día en orden, busca por teléfono y cambia el estado con historial", async () => {
    await prisma.adminUser.create({
      data: { id: ADMIN_ID, email: "dueña@salon.es", role: "OWNER" },
    });
    await repository.create(newBooking({ start: 720, email: "luis@correo.es" }));
    await repository.create(newBooking({ start: 600 }));

    const day = await admin.list({ date: DAY, page: 1 });
    expect(day.items.map((item) => item.customer.email)).toEqual([
      "ana@correo.es",
      "luis@correo.es",
    ]);
    expect((await admin.list({ date: today, search: "600 000", page: 1 })).total).toBe(2);
    expect((await admin.list({ date: DAY, status: "CONFIRMED", page: 1 })).total).toBe(0);

    const id = day.items[0]!.id;
    expect(
      await admin.changeStatus({
        id,
        from: "PENDING",
        to: "CONFIRMED",
        adminId: ADMIN_ID,
        note: "Llamada",
      }),
    ).toBe(true);
    // Otra persona del equipo con la página sin recargar: no pisa el cambio.
    expect(
      await admin.changeStatus({ id, from: "PENDING", to: "CANCELLED", adminId: ADMIN_ID }),
    ).toBe(false);
    const detail = await admin.get(id);
    expect(detail?.status).toBe("CONFIRMED");
    expect(detail?.statusChanges.map((change) => change.toStatus)).toEqual([
      "PENDING",
      "CONFIRMED",
    ]);
    expect(detail?.statusChanges[1]?.adminUser?.email).toBe("dueña@salon.es");
  });

  it("al cancelar, la hora vuelve a quedar libre", async () => {
    await prisma.adminUser.create({
      data: { id: ADMIN_ID, email: "dueña@salon.es", role: "OWNER" },
    });
    const created = await repository.create(newBooking({}));
    if (created.kind !== "created") throw new Error(created.kind);
    expect((await repository.create(newBooking({ email: "b@correo.es" }))).kind).toBe("slotTaken");
    await admin.changeStatus({
      id: created.id,
      from: "PENDING",
      to: "CANCELLED",
      adminId: ADMIN_ID,
    });
    expect((await repository.create(newBooking({ email: "b@correo.es" }))).kind).toBe("created");
  });
});
