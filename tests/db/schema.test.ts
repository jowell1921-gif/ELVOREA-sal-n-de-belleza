import { afterAll, beforeEach, describe, expect, it } from "vitest";
import { legalEntity } from "@/content/legal";

import { services, serviceCategories } from "@/content/catalog";
import { professionals } from "@/content/team";
import { createPrismaClient } from "@/lib/server/db";

import { getTestDatabaseUrl } from "./test-database";

const prisma = createPrismaClient(getTestDatabaseUrl(), 3);

afterAll(async () => {
  await prisma.$disconnect();
});

describe("datos iniciales (seed)", () => {
  it("cargan el mismo catálogo y equipo que la web", async () => {
    expect(await prisma.serviceCategory.count()).toBe(serviceCategories.length);
    expect(await prisma.service.count()).toBe(services.length);
    expect(await prisma.professional.count()).toBe(professionals.length);
    const links = services.reduce((total, service) => total + service.professionalSlugs.length, 0);
    expect(await prisma.professionalService.count()).toBe(links);
  });

  it("configuran el salón con los datos legales del titular (src/content/legal.ts)", async () => {
    const settings = await prisma.salonSettings.findUniqueOrThrow({ where: { id: 1 } });
    expect(settings.timezone).toBe("Europe/Madrid");
    expect(settings.legalTaxId).toBe(legalEntity.taxId);
  });

  it("no crean usuarios del panel, clientes ni citas", async () => {
    expect(await prisma.adminUser.count()).toBe(0);
    expect(await prisma.customer.count()).toBe(0);
  });
});

describe("seguridad", () => {
  it("todas las tablas tienen RLS activado (la API pública de Supabase no puede leerlas)", async () => {
    const rows = await prisma.$queryRawUnsafe<{ relname: string; relrowsecurity: boolean }[]>(
      `SELECT c.relname, c.relrowsecurity FROM pg_class c
       JOIN pg_namespace n ON n.oid = c.relnamespace
       WHERE n.nspname = 'public' AND c.relkind = 'r'`,
    );
    expect(rows.length).toBeGreaterThanOrEqual(19);
    expect(rows.filter((row) => !row.relrowsecurity).map((row) => row.relname)).toEqual([]);
  });
});

describe("citas: restricción anti-solapamiento", () => {
  let ids: { customer: string; professional: string; service: string };

  beforeEach(async () => {
    await prisma.$executeRawUnsafe('TRUNCATE "appointments", "customers" CASCADE');
    const customer = await prisma.customer.create({
      data: { firstName: "Ana", lastName: "López", email: "ana@correo.es", phone: "600000000" },
    });
    const service = await prisma.service.findFirstOrThrow({ include: { professionals: true } });
    ids = {
      customer: customer.id,
      service: service.id,
      professional: service.professionals[0]!.professionalId,
    };
  });

  const appointment = (start: string, end: string, key: string, status?: "CANCELLED") => ({
    customerId: ids.customer,
    professionalId: ids.professional,
    serviceId: ids.service,
    startsAt: new Date(start),
    endsAt: new Date(end),
    serviceName: "Servicio",
    priceCents: 3000,
    priceFrom: false,
    durationMinutes: 60,
    idempotencyKey: key,
    ...(status ? { status } : {}),
  });

  it("rechaza dos citas activas solapadas del mismo profesional", async () => {
    await prisma.appointment.create({
      data: appointment("2027-01-12T10:00:00Z", "2027-01-12T11:00:00Z", "a"),
    });
    await expect(
      prisma.appointment.create({
        data: appointment("2027-01-12T10:30:00Z", "2027-01-12T11:30:00Z", "b"),
      }),
    ).rejects.toThrow();
  });

  it("permite citas contiguas y huecos que ocupaba una cita cancelada", async () => {
    await prisma.appointment.create({
      data: appointment("2027-01-12T10:00:00Z", "2027-01-12T11:00:00Z", "a", "CANCELLED"),
    });
    await prisma.appointment.create({
      data: appointment("2027-01-12T10:00:00Z", "2027-01-12T11:00:00Z", "b"),
    });
    await prisma.appointment.create({
      data: appointment("2027-01-12T11:00:00Z", "2027-01-12T12:00:00Z", "c"),
    });
    expect(await prisma.appointment.count()).toBe(3);
  });

  it("dos peticiones simultáneas por el mismo hueco: solo una se guarda", async () => {
    const results = await Promise.allSettled([
      prisma.appointment.create({
        data: appointment("2027-01-12T10:00:00Z", "2027-01-12T11:00:00Z", "x"),
      }),
      prisma.appointment.create({
        data: appointment("2027-01-12T10:15:00Z", "2027-01-12T11:15:00Z", "y"),
      }),
    ]);
    expect(results.filter((result) => result.status === "fulfilled")).toHaveLength(1);
    expect(await prisma.appointment.count()).toBe(1);
  });

  it("impide duplicar una cita con la misma clave de idempotencia", async () => {
    await prisma.appointment.create({
      data: appointment("2027-01-12T10:00:00Z", "2027-01-12T11:00:00Z", "same"),
    });
    await expect(
      prisma.appointment.create({
        data: appointment("2027-01-13T10:00:00Z", "2027-01-13T11:00:00Z", "same"),
      }),
    ).rejects.toThrow();
  });

  it("rechaza rangos invertidos y correos sin normalizar", async () => {
    await expect(
      prisma.appointment.create({
        data: appointment("2027-01-12T11:00:00Z", "2027-01-12T10:00:00Z", "inv"),
      }),
    ).rejects.toThrow();
    await expect(
      prisma.customer.create({
        data: { firstName: "B", lastName: "C", email: "Mayus@Correo.es", phone: "600000001" },
      }),
    ).rejects.toThrow();
  });
});
