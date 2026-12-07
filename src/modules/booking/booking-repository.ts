import type { PrismaClient } from "@/generated/prisma/client";

import type { BookingRules, BusyInterval, MinuteRange, ProfessionalAgenda } from "./availability";
import type { LocalDate } from "./zoned-time";

export interface BookableService {
  id: string;
  slug: string;
  name: string;
  durationMinutes: number;
  bufferMinutes: number;
  priceCents: number;
  priceFrom: boolean;
  /** Profesionales activos que lo realizan, en el orden del equipo. */
  professionals: { id: string; slug: string; name: string }[];
}

export interface BookingSetup {
  rules: BookingRules;
  businessHours: Map<number, MinuteRange[]>;
}

export interface AgendaData {
  agendas: ProfessionalAgenda[];
  /** Citas activas por profesional (para repartir cuando no hay preferencia). */
  appointments: { professionalId: string; startsAt: Date }[];
}

export interface NewBooking {
  customer: { email: string; firstName: string; lastName: string; phone: string };
  consent: { policyVersion: string; ipHash: string | null };
  appointment: {
    serviceId: string;
    professionalId: string;
    startsAt: Date;
    endsAt: Date;
    serviceName: string;
    priceCents: number;
    priceFrom: boolean;
    durationMinutes: number;
    notes?: string;
    idempotencyKey: string;
  };
}

export type CreateBookingResult =
  | { kind: "created"; id: string }
  | { kind: "slotTaken" }
  | { kind: "customerOverlap" }
  | { kind: "duplicate" };

export interface StoredBooking {
  id: string;
  customerEmail: string;
  professionalName: string;
  serviceName: string;
  startsAt: Date;
  durationMinutes: number;
  priceCents: number;
  priceFrom: boolean;
}

export interface BookingRepository {
  getSetup(): Promise<BookingSetup | null>;
  findService(slug: string): Promise<BookableService | null>;
  closedDates(from: LocalDate, to: LocalDate): Promise<Set<LocalDate>>;
  loadAgendas(professionalIds: string[], from: Date, to: Date): Promise<AgendaData>;
  countUpcoming(email: string, now: Date): Promise<number>;
  findByIdempotencyKey(key: string): Promise<StoredBooking | null>;
  create(booking: NewBooking): Promise<CreateBookingResult>;
}

const ACTIVE = ["PENDING", "CONFIRMED"] as const;

/** Traduce las violaciones de restricciones de PostgreSQL al resultado de la reserva. */
export function classifyBookingError(error: unknown): CreateBookingResult | null {
  const text = error instanceof Error ? `${error.message} ${JSON.stringify(error)}` : String(error);
  if (text.includes("appointments_customer_no_overlap")) return { kind: "customerOverlap" };
  if (text.includes("appointments_no_overlap") || text.includes("23P01")) {
    return { kind: "slotTaken" };
  }
  if (text.includes("idempotencyKey") || text.includes("P2002")) return { kind: "duplicate" };
  return null;
}

function toStored(row: {
  id: string;
  serviceName: string;
  startsAt: Date;
  durationMinutes: number;
  priceCents: number;
  priceFrom: boolean;
  customer: { email: string };
  professional: { name: string };
}): StoredBooking {
  return {
    id: row.id,
    customerEmail: row.customer.email,
    professionalName: row.professional.name,
    serviceName: row.serviceName,
    startsAt: row.startsAt,
    durationMinutes: row.durationMinutes,
    priceCents: row.priceCents,
    priceFrom: row.priceFrom,
  };
}

const STORED_SELECT = {
  id: true,
  serviceName: true,
  startsAt: true,
  durationMinutes: true,
  priceCents: true,
  priceFrom: true,
  customer: { select: { email: true } },
  professional: { select: { name: true } },
} as const;

function groupRanges(rows: { weekday: number; start: number; end: number }[]) {
  const map = new Map<number, MinuteRange[]>();
  for (const row of rows) {
    const list = map.get(row.weekday) ?? [];
    list.push({ start: row.start, end: row.end });
    map.set(row.weekday, list);
  }
  return map;
}

export function createPrismaBookingRepository(prisma: PrismaClient): BookingRepository {
  return {
    async getSetup() {
      const [settings, hours] = await Promise.all([
        prisma.salonSettings.findUnique({ where: { id: 1 } }),
        prisma.businessHours.findMany(),
      ]);
      if (!settings) return null;
      return {
        rules: {
          timezone: settings.timezone,
          leadMinutes: settings.bookingLeadMinutes,
          horizonDays: settings.bookingHorizonDays,
          slotIntervalMinutes: settings.slotIntervalMinutes,
        },
        businessHours: groupRanges(
          hours.map((row) => ({ weekday: row.weekday, start: row.opensAt, end: row.closesAt })),
        ),
      };
    },

    async findService(slug) {
      const service = await prisma.service.findFirst({
        where: { slug, active: true, category: { active: true } },
        select: {
          id: true,
          slug: true,
          name: true,
          durationMinutes: true,
          bufferMinutes: true,
          priceCents: true,
          priceFrom: true,
          professionals: {
            where: { professional: { active: true } },
            select: {
              professional: { select: { id: true, slug: true, name: true, sortOrder: true } },
            },
          },
        },
      });
      if (!service) return null;
      const { professionals, ...rest } = service;
      return {
        ...rest,
        professionals: professionals
          .map(({ professional }) => professional)
          .sort((a, b) => a.sortOrder - b.sortOrder)
          .map(({ id, slug: professionalSlug, name }) => ({ id, slug: professionalSlug, name })),
      };
    },

    async closedDates(from, to) {
      const rows = await prisma.closureDay.findMany({
        where: { date: { gte: new Date(`${from}T00:00:00Z`), lte: new Date(`${to}T00:00:00Z`) } },
        select: { date: true },
      });
      return new Set(rows.map((row) => row.date.toISOString().slice(0, 10)));
    },

    async loadAgendas(professionalIds, from, to) {
      const [schedules, timeOff, appointments] = await Promise.all([
        prisma.professionalSchedule.findMany({
          where: { professionalId: { in: professionalIds } },
        }),
        prisma.timeOff.findMany({
          where: {
            professionalId: { in: professionalIds },
            startsAt: { lt: to },
            endsAt: { gt: from },
          },
          select: { professionalId: true, startsAt: true, endsAt: true },
        }),
        prisma.appointment.findMany({
          where: {
            professionalId: { in: professionalIds },
            status: { in: [...ACTIVE] },
            startsAt: { lt: to },
            endsAt: { gt: from },
          },
          select: { professionalId: true, startsAt: true, endsAt: true },
        }),
      ]);

      const agendas = professionalIds.map((id): ProfessionalAgenda => {
        const busy: BusyInterval[] = [...timeOff, ...appointments]
          .filter((interval) => interval.professionalId === id)
          .map(({ startsAt, endsAt }) => ({ startsAt, endsAt }));
        return {
          id,
          weeklyRanges: groupRanges(
            schedules
              .filter((row) => row.professionalId === id)
              .map((row) => ({ weekday: row.weekday, start: row.startsAt, end: row.endsAt })),
          ),
          busy,
        };
      });
      return { agendas, appointments };
    },

    async countUpcoming(email, now) {
      return prisma.appointment.count({
        where: { customer: { email }, status: { in: [...ACTIVE] }, startsAt: { gt: now } },
      });
    },

    async findByIdempotencyKey(key) {
      const row = await prisma.appointment.findUnique({
        where: { idempotencyKey: key },
        select: STORED_SELECT,
      });
      return row ? toStored(row) : null;
    },

    async create({ customer, consent, appointment }) {
      try {
        const id = await prisma.$transaction(async (tx) => {
          // La ficha se crea con la primera cita y se actualiza con los datos más recientes.
          const { id: customerId } = await tx.customer.upsert({
            where: { email: customer.email },
            create: customer,
            update: {
              firstName: customer.firstName,
              lastName: customer.lastName,
              phone: customer.phone,
            },
            select: { id: true },
          });
          const created = await tx.appointment.create({
            data: { ...appointment, customerId, source: "WEB" },
            select: { id: true },
          });
          await tx.appointmentStatusChange.create({
            data: { appointmentId: created.id, fromStatus: null, toStatus: "PENDING" },
          });
          await tx.consentRecord.create({
            data: { purpose: "BOOKING", customerId, ...consent },
          });
          return created.id;
        });
        return { kind: "created", id };
      } catch (error) {
        const known = classifyBookingError(error);
        if (known) return known;
        throw error;
      }
    },
  };
}
