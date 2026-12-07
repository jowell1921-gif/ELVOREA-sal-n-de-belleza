import { describe, expect, it, vi } from "vitest";

import { PRIVACY_POLICY_VERSION } from "@/content/legal";
import { createMemoryRateLimiter } from "@/lib/server/rate-limit";

import type { BookingRequest } from "./booking-api";
import { createBookingHandlers } from "./booking-http";
import type { BookingRepository, NewBooking, StoredBooking } from "./booking-repository";
import { createBookingService } from "./booking-service";
import { zonedTimeToUtc } from "./zoned-time";

const TZ = "Europe/Madrid";
// Lunes 07/12/2026 a las 10:00 en Madrid. Se reserva el martes 08 (salón de 10:00 a 14:00).
const NOW = new Date("2026-12-07T09:00:00Z");
const TUESDAY = "2026-12-08";
const tuesday = (minutes: number) => zonedTimeToUtc(TUESDAY, minutes, TZ);

const PROFESSIONALS = [
  { id: "p-ana", slug: "ana", name: "Ana" },
  { id: "p-eva", slug: "eva", name: "Eva" },
];

function fakeRepository() {
  const created: (NewBooking & { id: string })[] = [];
  const existing: { professionalId: string; startsAt: Date; endsAt: Date }[] = [];
  let upcoming = 0;
  const repository: BookingRepository = {
    async getSetup() {
      return {
        rules: { timezone: TZ, leadMinutes: 120, horizonDays: 60, slotIntervalMinutes: 30 },
        businessHours: new Map([[2, [{ start: 600, end: 840 }]]]),
      };
    },
    async findService(slug) {
      return slug === "corte"
        ? {
            id: "s-corte",
            slug: "corte",
            name: "Corte",
            durationMinutes: 60,
            bufferMinutes: 0,
            priceCents: 3800,
            priceFrom: false,
            professionals: PROFESSIONALS,
          }
        : null;
    },
    async closedDates() {
      return new Set();
    },
    async loadAgendas(ids) {
      const all = [
        ...existing,
        ...created.map((entry) => ({
          professionalId: entry.appointment.professionalId,
          startsAt: entry.appointment.startsAt,
          endsAt: entry.appointment.endsAt,
        })),
      ];
      return {
        agendas: ids.map((id) => ({
          id,
          weeklyRanges: new Map([[2, [{ start: 600, end: 840 }]]]),
          busy: all.filter((entry) => entry.professionalId === id),
        })),
        appointments: all.filter((entry) => ids.includes(entry.professionalId)),
      };
    },
    async countUpcoming() {
      return upcoming;
    },
    async findByIdempotencyKey(key) {
      const found = created.find((entry) => entry.appointment.idempotencyKey === key);
      if (!found) return null;
      const stored: StoredBooking = {
        id: found.id,
        customerEmail: found.customer.email,
        professionalName: PROFESSIONALS.find((p) => p.id === found.appointment.professionalId)!
          .name,
        serviceName: found.appointment.serviceName,
        startsAt: found.appointment.startsAt,
        durationMinutes: found.appointment.durationMinutes,
        priceCents: found.appointment.priceCents,
        priceFrom: found.appointment.priceFrom,
      };
      return stored;
    },
    async create(booking) {
      const id = `0000000${created.length + 1}-aaaa-4bbb-8ccc-dddddddddddd`;
      created.push({ ...booking, id });
      return { kind: "created", id };
    },
  };
  return {
    repository,
    created,
    existing,
    setUpcoming: (value: number) => (upcoming = value),
  };
}

function setup(options: { failMail?: boolean } = {}) {
  const store = fakeRepository();
  const sent: { to: string; subject: string }[] = [];
  const reportError = vi.fn();
  const service = createBookingService({
    repository: store.repository,
    mailer: {
      send: async (email) => {
        if (options.failMail) throw new Error("Resend");
        sent.push(email);
      },
    },
    salonEmail: "salon@example.com",
    adminAppointmentUrl: (id) => `https://elvorea.example/admin/citas/${id}`,
    availabilityRateLimiter: createMemoryRateLimiter({
      name: "a",
      requests: 100,
      windowSeconds: 60,
    }),
    bookingRateLimiter: createMemoryRateLimiter({ name: "b", requests: 10, windowSeconds: 3600 }),
    hashIp: (ip) => `h-${ip}`.padEnd(64, "0"),
    reportError,
    now: () => NOW,
  });
  return { service, store, sent, reportError };
}

const request = (overrides: Partial<BookingRequest> = {}): BookingRequest => ({
  serviceSlug: "corte",
  professionalSlug: null,
  date: TUESDAY,
  time: "10:00",
  firstName: "Ana",
  lastName: "López",
  phone: "600 000 000",
  notes: "",
  privacy: true,
  idempotencyKey: "6f1c2b9e-0d3a-4f5b-9c1e-2a7b8c9d0e1f",
  ...overrides,
});

const book = (
  ctx: ReturnType<typeof setup>,
  body: unknown,
  sessionEmail: string | null = "ana@correo.es",
) => ctx.service.createBooking({ body, sessionEmail, ip: "203.0.113.7" });

describe("disponibilidad", () => {
  it("devuelve las horas libres por día dentro de la ventana de reserva", async () => {
    const { service } = setup();
    const result = await service.getAvailability({
      query: { service: "corte", from: "2026-12-07", days: "3" },
      ip: null,
    });
    expect(result).toMatchObject({ status: "ok", window: { first: "2026-12-07" } });
    if (result.status !== "ok") throw new Error();
    expect(result.days["2026-12-07"]).toEqual([]); // lunes: cerrado
    expect(result.days[TUESDAY]).toEqual([
      "10:00",
      "10:30",
      "11:00",
      "11:30",
      "12:00",
      "12:30",
      "13:00",
    ]);
  });

  it("rechaza consultas mal formadas o de servicios inexistentes", async () => {
    const { service } = setup();
    expect(
      (
        await service.getAvailability({
          query: { service: "corte", from: "ayer", days: "3" },
          ip: null,
        })
      ).status,
    ).toBe("invalid");
    expect(
      (
        await service.getAvailability({
          query: { service: "nada", from: TUESDAY, days: "1" },
          ip: null,
        })
      ).status,
    ).toBe("unavailable");
    expect(
      (
        await service.getAvailability({
          query: { service: "corte", professional: "otra", from: TUESDAY, days: "1" },
          ip: null,
        })
      ).status,
    ).toBe("unavailable");
  });
});

describe("crear una cita", () => {
  it("sin sesión verificada no reserva", async () => {
    const ctx = setup();
    expect((await book(ctx, request(), null)).status).toBe("unauthenticated");
    expect(ctx.store.created).toHaveLength(0);
  });

  it("crea la cita pendiente con los datos del servidor, no los del navegador", async () => {
    const ctx = setup();
    const result = await book(ctx, { ...request(), priceCents: 1, email: "otro@correo.es" });
    expect(result.status).toBe("created");
    expect(result.booking).toMatchObject({
      serviceName: "Corte",
      priceCents: 3800,
      time: "10:00",
      reference: "00000001",
    });
    const [saved] = ctx.store.created;
    expect(saved?.customer.email).toBe("ana@correo.es");
    expect(saved?.appointment).toMatchObject({
      priceCents: 3800,
      durationMinutes: 60,
      startsAt: tuesday(600),
      endsAt: tuesday(660),
    });
    expect(saved?.consent.policyVersion).toBe(PRIVACY_POLICY_VERSION);
    expect(saved?.appointment.notes).toBeUndefined();
  });

  it("avisa al cliente y al salón por correo", async () => {
    const ctx = setup();
    await book(ctx, request());
    expect(ctx.sent.map((email) => email.to)).toEqual(["ana@correo.es", "salon@example.com"]);
    expect(ctx.sent[0]?.subject).toContain("Hemos recibido tu solicitud");
  });

  it("si los correos fallan, la cita queda creada y el error se registra", async () => {
    const ctx = setup({ failMail: true });
    expect((await book(ctx, request())).status).toBe("created");
    expect(ctx.reportError).toHaveBeenCalledTimes(2);
  });

  it("sin preferencia, asigna a quien está libre y reparte el trabajo", async () => {
    const ctx = setup();
    ctx.store.existing.push({
      professionalId: "p-ana",
      startsAt: tuesday(600),
      endsAt: tuesday(660),
    });
    await book(ctx, request());
    expect(ctx.store.created[0]?.appointment.professionalId).toBe("p-eva");
    await book(
      ctx,
      request({ time: "12:00", idempotencyKey: "7f1c2b9e-0d3a-4f5b-9c1e-2a7b8c9d0e1f" }),
    );
    // Ana tiene 1 cita y Eva 1: empate → el primero del equipo.
    expect(ctx.store.created[1]?.appointment.professionalId).toBe("p-ana");
  });

  it("rechaza una hora ocupada, fuera de la rejilla o fuera del horario", async () => {
    const ctx = setup();
    ctx.store.existing.push({
      professionalId: "p-ana",
      startsAt: tuesday(600),
      endsAt: tuesday(660),
    });
    expect((await book(ctx, request({ professionalSlug: "ana" }))).status).toBe("slotTaken");
    expect((await book(ctx, request({ time: "10:10" }))).status).toBe("slotTaken");
    expect((await book(ctx, request({ time: "13:30" }))).status).toBe("slotTaken");
    expect((await book(ctx, request({ date: "2026-12-06" }))).status).toBe("slotTaken");
  });

  it("un doble envío devuelve la misma cita sin duplicarla", async () => {
    const ctx = setup();
    const first = await book(ctx, request());
    const second = await book(ctx, request());
    expect(second).toEqual(first);
    expect(ctx.store.created).toHaveLength(1);
    expect((await book(ctx, request(), "otra@correo.es")).status).toBe("invalid");
  });

  it("limita las citas futuras por persona", async () => {
    const ctx = setup();
    ctx.store.setUpcoming(3);
    expect((await book(ctx, request())).status).toBe("limitReached");
  });

  it("valida los datos de la persona", async () => {
    const ctx = setup();
    expect((await book(ctx, request({ phone: "123" }))).status).toBe("invalid");
    expect((await book(ctx, request({ privacy: false }))).status).toBe("invalid");
    expect((await book(ctx, { ...request(), professionalSlug: "otra" })).status).toBe(
      "unavailable",
    );
  });
});

describe("rutas HTTP de reservas", () => {
  const site = "https://elvorea.example";
  const handlers = (ctx = setup(), email: string | null = "ana@correo.es") =>
    createBookingHandlers({
      getService: () => ctx.service,
      getSessionEmail: async (token) => (token === "valid" ? email : null),
      siteUrl: site,
      reportError: vi.fn(),
    });

  const post = (headers: Record<string, string>) =>
    handlers().create(
      new Request(`${site}/api/bookings`, {
        method: "POST",
        headers: { "content-type": "application/json", ...headers },
        body: JSON.stringify(request()),
      }),
    );

  it("crea la cita con la cookie de sesión y el origen propio", async () => {
    const response = await post({ origin: site, cookie: "elvorea_session=valid" });
    expect(response.status).toBe(201);
    expect(response.headers.get("cache-control")).toBe("no-store");
  });

  it("sin sesión responde 401; desde otra web, 400", async () => {
    expect((await post({ origin: site })).status).toBe(401);
    expect(
      (await post({ origin: "https://malicioso.example", cookie: "elvorea_session=valid" })).status,
    ).toBe(400);
  });

  it("la disponibilidad se consulta por GET con parámetros", async () => {
    const response = await handlers().availability(
      new Request(`${site}/api/bookings/availability?service=corte&from=${TUESDAY}&days=1`),
    );
    expect(response.status).toBe(200);
    expect(await response.json()).toMatchObject({
      status: "ok",
      days: { [TUESDAY]: expect.any(Array) },
    });
  });
});
