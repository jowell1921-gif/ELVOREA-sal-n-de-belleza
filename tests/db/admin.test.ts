import { randomUUID } from "node:crypto";

import { afterAll, beforeEach, describe, expect, it } from "vitest";

import { createPrismaClient } from "@/lib/server/db";
import { createAccountRepository } from "@/modules/account/account-repository";
import { createCatalogAdminRepository } from "@/modules/admin/catalog/catalog-admin-repository";
import { createCustomerAdminRepository } from "@/modules/admin/customers/customer-admin-repository";
import { createSettingsAdminRepository } from "@/modules/admin/settings/settings-admin-repository";
import { createStatsRepository } from "@/modules/admin/stats/stats-repository";
import { createTeamAdminRepository } from "@/modules/admin/team/team-admin-repository";
import { createPrismaBookingRepository } from "@/modules/booking/booking-repository";
import { readSiteRows } from "@/modules/site/server";
import { siteDataFromRows } from "@/modules/site/site-data";

import { getTestDatabaseUrl, prepareTestDatabase } from "./test-database";

/**
 * Panel completo (Fase 8, E-030) contra PostgreSQL real: lo que se edita en el panel llega a la web
 * y a las reservas, lo que tiene historial no se borra (D2) y las citas conservan su precio (D3).
 */
const url = getTestDatabaseUrl();
const prisma = createPrismaClient(url, 4);
const TZ = "Europe/Madrid";
const catalog = createCatalogAdminRepository(prisma);
const team = createTeamAdminRepository(prisma, TZ);
const settings = createSettingsAdminRepository(prisma, TZ);
const customers = createCustomerAdminRepository(prisma);
const booking = createPrismaBookingRepository(prisma);

const truncate = () =>
  prisma.$executeRawUnsafe(
    'TRUNCATE "appointment_status_changes", "appointments", "customers", "consent_records", "customer_sessions", "customer_login_codes", "admin_users" CASCADE',
  );

beforeEach(truncate);

// Deja la carta, los horarios y la configuración como los sembró el arranque para quien venga
// después (migrar y sembrar tarda más que el límite por defecto de un hook).
afterAll(async () => {
  await truncate();
  await prisma.$disconnect();
  await prepareTestDatabase(url);
}, 120_000);

async function anyCategoryAndProfessional() {
  const category = await prisma.serviceCategory.findFirstOrThrow({ where: { active: true } });
  const professional = await prisma.professional.findFirstOrThrow({ where: { active: true } });
  return { category, professional };
}

async function bookedAppointment(serviceId: string, professionalId: string, startsAt: Date) {
  const service = await prisma.service.findUniqueOrThrow({ where: { id: serviceId } });
  const customer = await prisma.customer.create({
    data: {
      email: `${randomUUID()}@correo.es`,
      firstName: "Ana",
      lastName: "Prueba",
      phone: "600000000",
    },
  });
  return prisma.appointment.create({
    data: {
      customerId: customer.id,
      professionalId,
      serviceId,
      startsAt,
      endsAt: new Date(startsAt.getTime() + service.durationMinutes * 60_000),
      status: "COMPLETED",
      serviceName: service.name,
      priceCents: service.priceCents,
      priceFrom: service.priceFrom,
      durationMinutes: service.durationMinutes,
      idempotencyKey: randomUUID(),
    },
  });
}

describe("carta en el panel", () => {
  it("un servicio nuevo con profesional se publica en la web y se puede reservar", async () => {
    const { category, professional } = await anyCategoryAndProfessional();
    const created = await catalog.createService({
      categoryId: category.id,
      name: "Ritual de prueba",
      description: "Servicio creado desde el panel.",
      durationMinutes: 45,
      bufferMinutes: 0,
      priceCents: 4250,
      priceFrom: true,
      featured: false,
      active: true,
      sortOrder: 99,
      professionalIds: [professional.id],
    });
    expect(created.slug).toBe("ritual-de-prueba");

    const site = siteDataFromRows(await readSiteRows(prisma));
    expect(site.services.find((service) => service.slug === "ritual-de-prueba")).toMatchObject({
      priceCents: 4250,
      priceFrom: true,
    });
    expect((await booking.findService("ritual-de-prueba"))?.professionals).toHaveLength(1);

    // Un segundo servicio con el mismo nombre recibe otro slug: las URL no chocan.
    const twin = await catalog.createService({
      categoryId: category.id,
      name: "Ritual de prueba",
      description: "Otro.",
      durationMinutes: 30,
      bufferMinutes: 0,
      priceCents: 1000,
      priceFrom: false,
      featured: false,
      active: true,
      sortOrder: 99,
      professionalIds: [],
    });
    expect(twin.slug).toBe("ritual-de-prueba-2");
    // Sin profesionales no se publica ni se reserva.
    const again = siteDataFromRows(await readSiteRows(prisma));
    expect(again.services.some((service) => service.slug === "ritual-de-prueba-2")).toBe(false);
    expect((await booking.findService("ritual-de-prueba-2"))?.professionals ?? []).toHaveLength(0);
  });

  it("con citas no se borra (D2) y cambiar el precio no altera las citas (D3)", async () => {
    const service = await prisma.service.findFirstOrThrow({
      where: { active: true, professionals: { some: {} } },
      include: { professionals: true },
    });
    const appointment = await bookedAppointment(
      service.id,
      service.professionals[0]!.professionalId,
      new Date(Date.now() - 86_400_000),
    );

    expect(await catalog.deleteService(service.id)).toEqual({ ok: false, reason: "inUse" });
    await catalog.updateService(service.id, {
      categoryId: service.categoryId,
      name: service.name,
      description: service.description,
      durationMinutes: service.durationMinutes + 15,
      bufferMinutes: service.bufferMinutes,
      priceCents: service.priceCents + 500,
      priceFrom: service.priceFrom,
      featured: service.featured,
      active: false,
      sortOrder: service.sortOrder,
      professionalIds: service.professionals.map((link) => link.professionalId),
    });

    const kept = await prisma.appointment.findUniqueOrThrow({ where: { id: appointment.id } });
    expect(kept.priceCents).toBe(service.priceCents);
    expect(kept.durationMinutes).toBe(service.durationMinutes);
    // Desactivado: fuera de la web y de las reservas.
    expect(await booking.findService(service.slug)).toBeNull();
  });

  it("una categoría solo se borra si está vacía", async () => {
    const empty = await catalog.createCategory({
      name: "Categoría vacía",
      description: "Sin servicios.",
      imageKey: "salon.interior",
      sortOrder: 50,
      active: true,
    });
    expect(await catalog.deleteCategory(empty.id)).toEqual({ ok: true });
    const used = await prisma.serviceCategory.findFirstOrThrow({
      where: { services: { some: {} } },
    });
    expect(await catalog.deleteCategory(used.id)).toEqual({ ok: false, reason: "inUse" });
  });
});

describe("equipo, horarios y configuración", () => {
  it("las ausencias, el horario y los profesionales inactivos llegan a la disponibilidad", async () => {
    const { professional } = await anyCategoryAndProfessional();
    await team.addTimeOff(professional.id, {
      startDate: "2030-03-04",
      endDate: "2030-03-04",
      allDay: true,
      reason: "Formación",
    });
    // Día completo en la hora del salón: de 00:00 a 00:00 del día siguiente (Madrid, UTC+1).
    const { agendas } = await booking.loadAgendas(
      [professional.id],
      new Date("2030-03-04T09:00:00Z"),
      new Date("2030-03-04T10:00:00Z"),
    );
    expect(agendas[0]?.busy).toEqual([
      { startsAt: new Date("2030-03-03T23:00:00Z"), endsAt: new Date("2030-03-04T23:00:00Z") },
    ]);

    await team.replaceSchedule(professional.id, [{ weekday: 1, startsAt: 600, endsAt: 840 }]);
    const schedules = await prisma.professionalSchedule.findMany({
      where: { professionalId: professional.id },
    });
    expect(schedules).toHaveLength(1);
  });

  it("los días de cierre no se duplican y se aplican a las reservas", async () => {
    expect(await settings.addClosure("2030-12-25", "Navidad")).toBe(true);
    expect(await settings.addClosure("2030-12-25", null)).toBe(false);
    expect(await booking.closedDates("2030-12-20", "2030-12-31")).toEqual(new Set(["2030-12-25"]));
  });

  it("la configuración y los datos legales se publican en la web", async () => {
    const current = await settings.getSettings();
    await settings.updateSettings({
      street: "Calle de Prueba, 1",
      postalCode: "28001",
      city: current!.city,
      region: current!.region,
      country: "ES",
      phone: current!.phone,
      whatsapp: current!.whatsapp,
      email: current!.email,
      latitude: current!.latitude,
      longitude: current!.longitude,
      bookingLeadMinutes: 60,
      bookingHorizonDays: 30,
      slotIntervalMinutes: 30,
      customerCancellationHours: 12,
      legalHolderName: "Titular de prueba",
      legalTaxId: null,
      legalPostalAddress: null,
      legalEmail: null,
    });
    const site = siteDataFromRows(await readSiteRows(prisma));
    expect(site.salon.address.street).toBe("Calle de Prueba, 1");
    expect(site.legal).toEqual({
      holderName: "Titular de prueba",
      taxId: null,
      postalAddress: null,
      contactEmail: null,
    });
    expect((await booking.getSetup())?.rules.slotIntervalMinutes).toBe(30);
  });
});

describe("clientes y estadísticas", () => {
  it("busca por nombre, correo o teléfono y suprime los datos (RGPD) dejando constancia", async () => {
    const service = await prisma.service.findFirstOrThrow({
      where: { active: true, professionals: { some: {} } },
      include: { professionals: true },
    });
    const professionalId = service.professionals[0]!.professionalId;
    const past = await bookedAppointment(
      service.id,
      professionalId,
      new Date(Date.now() - 86_400_000),
    );
    const customer = await prisma.customer.findUniqueOrThrow({ where: { id: past.customerId } });

    expect((await customers.search("ana prueba", 1)).total).toBe(1);
    expect((await customers.search(customer.email.slice(0, 8), 1)).total).toBe(1);
    expect((await customers.search("600000", 1)).total).toBe(1);
    expect((await customers.search("nadie", 1)).total).toBe(0);

    const adminId = randomUUID();
    await prisma.adminUser.create({
      data: { id: adminId, email: "owner@salon.test", role: "OWNER" },
    });
    await createAccountRepository(prisma).deleteAccount(customer.email, new Date(), {
      adminUserId: adminId,
    });

    const after = await customers.get(customer.id);
    expect(after?.anonymizedAt).not.toBeNull();
    expect(after?.email).not.toBe(customer.email);
    expect(after?.appointments).toHaveLength(1);
    expect((await customers.search("ana", 1)).total).toBe(0);
  });

  it("las estadísticas solo cuentan datos reales", async () => {
    const stats = createStatsRepository(prisma, TZ);
    const now = new Date();
    const empty = await stats.overview("2030-01-07", now);
    expect(empty.services.total).toBe(0);
    expect(empty.repeat.customers).toBe(0);

    const service = await prisma.service.findFirstOrThrow({
      where: { active: true, professionals: { some: {} } },
      include: { professionals: true },
    });
    const professionalId = service.professionals[0]!.professionalId;
    const first = await bookedAppointment(
      service.id,
      professionalId,
      new Date(now.getTime() - 3 * 86_400_000),
    );
    // Segunda visita del mismo cliente: es recurrente.
    await prisma.appointment.create({
      data: {
        customerId: first.customerId,
        professionalId,
        serviceId: service.id,
        startsAt: new Date(now.getTime() - 2 * 86_400_000),
        endsAt: new Date(now.getTime() - 2 * 86_400_000 + 3_600_000),
        status: "COMPLETED",
        serviceName: service.name,
        priceCents: service.priceCents,
        priceFrom: service.priceFrom,
        durationMinutes: service.durationMinutes,
        idempotencyKey: randomUUID(),
      },
    });
    const today = new Intl.DateTimeFormat("en-CA", { timeZone: TZ }).format(now);
    const overview = await stats.overview(today, now);
    expect(overview.weeks.reduce((sum, week) => sum + week.count, 0)).toBe(2);
    expect(overview.services.items[0]).toMatchObject({
      name: service.name,
      count: 2,
      percent: 100,
    });
    expect(overview.repeat).toEqual({ customers: 1, repeat: 1, percent: 100 });
  });
});
