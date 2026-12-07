import { PRIVACY_POLICY_VERSION } from "@/content/legal";
import type { Mailer } from "@/lib/server/mailer";
import type { ErrorContext } from "@/lib/server/observability";
import { secondsUntil, type RateLimiter } from "@/lib/server/rate-limit";

import {
  availabilityQuerySchema,
  bookingReference,
  bookingRequestSchema,
  MAX_UPCOMING_APPOINTMENTS,
  type AvailabilityResponse,
  type BookingStatus,
  type BookingSummary,
} from "./booking-api";
import { buildBookingReceivedEmail, buildSalonBookingEmail } from "./booking-email";
import { toBookingSummary } from "./booking-summary";
import type { BookableService, BookingRepository, BookingSetup } from "./booking-repository";
import { bookingWindow, computeDaySlots, pickProfessional, type Slot } from "./availability";
import { addDays, timeToMinutes, zonedTimeToUtc, type LocalDate } from "./zoned-time";

export interface BookingServiceDeps {
  repository: BookingRepository;
  mailer: Mailer;
  /** Buzón del salón que recibe los avisos de citas nuevas. */
  salonEmail: string;
  /** URL de la ficha de la cita en el panel (para el aviso al salón). */
  adminAppointmentUrl: (id: string) => string;
  availabilityRateLimiter: RateLimiter;
  bookingRateLimiter: RateLimiter;
  hashIp: (ip: string) => string;
  reportError: (error: unknown, context?: ErrorContext) => void;
  now?: () => Date;
}

export interface BookingResult {
  status: BookingStatus;
  booking?: BookingSummary;
  retryAfter?: number;
}

/**
 * Reservas. La disponibilidad SIEMPRE se calcula aquí, en el servidor, con los datos de la base de
 * datos: nada de lo que envía el navegador (horas, precios, profesionales) se da por bueno.
 */
export function createBookingService(deps: BookingServiceDeps) {
  const now = deps.now ?? (() => new Date());

  /** Horas libres de un rango de días para los profesionales indicados. */
  async function daySlots(
    setup: BookingSetup,
    service: BookableService,
    professionalIds: string[],
    from: LocalDate,
    to: LocalDate,
  ) {
    const tz = setup.rules.timezone;
    const [closed, { agendas, appointments }] = await Promise.all([
      deps.repository.closedDates(from, to),
      deps.repository.loadAgendas(
        professionalIds,
        zonedTimeToUtc(from, 0, tz),
        zonedTimeToUtc(addDays(to, 1), 0, tz),
      ),
    ]);
    const input = {
      rules: setup.rules,
      now: now(),
      businessHours: setup.businessHours,
      closedDates: closed,
      blockMinutes: service.durationMinutes + service.bufferMinutes,
      professionals: agendas,
    };
    return { input, appointments };
  }

  return {
    async getAvailability({
      query,
      ip,
    }: {
      query: Record<string, string | undefined>;
      ip: string | null;
    }): Promise<AvailabilityResponse & { retryAfter?: number }> {
      const parsed = availabilityQuerySchema.safeParse(query);
      if (!parsed.success) return { status: "invalid" };

      const limit = await deps.availabilityRateLimiter.limit(ip ? deps.hashIp(ip) : "unknown");
      if (!limit.success) {
        return { status: "rateLimited", retryAfter: secondsUntil(limit.reset, now().getTime()) };
      }

      try {
        const [setup, service] = await Promise.all([
          deps.repository.getSetup(),
          deps.repository.findService(parsed.data.service),
        ]);
        if (!setup || !service) return { status: "unavailable" };
        const candidates = parsed.data.professional
          ? service.professionals.filter((person) => person.slug === parsed.data.professional)
          : service.professionals;
        if (candidates.length === 0) return { status: "unavailable" };

        const window = bookingWindow(setup.rules, now());
        const from = parsed.data.from < window.first ? window.first : parsed.data.from;
        const requestedTo = addDays(parsed.data.from, parsed.data.days - 1);
        const to = requestedTo > window.last ? window.last : requestedTo;
        const days: Record<string, string[]> = {};
        if (from <= to) {
          const { input } = await daySlots(
            setup,
            service,
            candidates.map((person) => person.id),
            from,
            to,
          );
          for (let date = from; date <= to; date = addDays(date, 1)) {
            days[date] = computeDaySlots(input, date).map((slot) => slot.time);
          }
        }
        return { status: "ok", window, days };
      } catch (error) {
        deps.reportError(error, { step: "booking.availability" });
        return { status: "error" };
      }
    },

    async createBooking({
      body,
      sessionEmail,
      ip,
    }: {
      body: unknown;
      sessionEmail: string | null;
      ip: string | null;
    }): Promise<BookingResult> {
      const parsed = bookingRequestSchema.safeParse(body);
      if (!parsed.success) return { status: "invalid" };
      if (!sessionEmail) return { status: "unauthenticated" };
      const request = parsed.data;

      const limits = await Promise.all([
        deps.bookingRateLimiter.limit(`email:${sessionEmail}`),
        deps.bookingRateLimiter.limit(ip ? `ip:${deps.hashIp(ip)}` : "ip:unknown"),
      ]);
      const blocked = limits.find((limit) => !limit.success);
      if (blocked) {
        return { status: "rateLimited", retryAfter: secondsUntil(blocked.reset, now().getTime()) };
      }

      try {
        const [setup, service, existing] = await Promise.all([
          deps.repository.getSetup(),
          deps.repository.findService(request.serviceSlug),
          deps.repository.findByIdempotencyKey(request.idempotencyKey),
        ]);
        if (!setup) return { status: "unavailable" };
        const tz = setup.rules.timezone;

        // Doble envío del mismo formulario: se devuelve la cita ya creada, sin duplicarla.
        if (existing) {
          return existing.customerEmail === sessionEmail
            ? { status: "created", booking: toBookingSummary(existing, tz) }
            : { status: "invalid" };
        }
        if (!service) return { status: "unavailable" };

        const candidates = request.professionalSlug
          ? service.professionals.filter((person) => person.slug === request.professionalSlug)
          : service.professionals;
        if (candidates.length === 0) return { status: "unavailable" };

        if (
          (await deps.repository.countUpcoming(sessionEmail, now())) >= MAX_UPCOMING_APPOINTMENTS
        ) {
          return { status: "limitReached" };
        }

        // Se recalcula la disponibilidad del día: la hora debe seguir libre AHORA.
        const { input, appointments } = await daySlots(
          setup,
          service,
          candidates.map((person) => person.id),
          request.date,
          request.date,
        );
        const slot: Slot | undefined = computeDaySlots(input, request.date).find(
          (entry) => entry.time === request.time,
        );
        if (!slot || timeToMinutes(request.time) === null) return { status: "slotTaken" };

        const countThatDay = new Map<string, number>();
        for (const appointment of appointments) {
          countThatDay.set(
            appointment.professionalId,
            (countThatDay.get(appointment.professionalId) ?? 0) + 1,
          );
        }
        const professionalId = pickProfessional(
          slot.professionalIds,
          countThatDay,
          service.professionals.map((person) => person.id),
        );
        const professional = service.professionals.find((person) => person.id === professionalId);
        if (!professional) return { status: "slotTaken" };

        const blockMinutes = service.durationMinutes + service.bufferMinutes;
        const result = await deps.repository.create({
          customer: {
            email: sessionEmail,
            firstName: request.firstName,
            lastName: request.lastName,
            phone: request.phone,
          },
          consent: { policyVersion: PRIVACY_POLICY_VERSION, ipHash: ip ? deps.hashIp(ip) : null },
          appointment: {
            serviceId: service.id,
            professionalId: professional.id,
            startsAt: slot.startsAt,
            endsAt: new Date(slot.startsAt.getTime() + blockMinutes * 60_000),
            serviceName: service.name,
            priceCents: service.priceCents,
            priceFrom: service.priceFrom,
            durationMinutes: service.durationMinutes,
            idempotencyKey: request.idempotencyKey,
            ...(request.notes ? { notes: request.notes } : {}),
          },
        });

        if (result.kind === "slotTaken" || result.kind === "customerOverlap") {
          return { status: result.kind };
        }
        if (result.kind === "duplicate") {
          const stored = await deps.repository.findByIdempotencyKey(request.idempotencyKey);
          return stored && stored.customerEmail === sessionEmail
            ? { status: "created", booking: toBookingSummary(stored, tz) }
            : { status: "invalid" };
        }

        const booking: BookingSummary = {
          reference: bookingReference(result.id),
          serviceName: service.name,
          professionalName: professional.name,
          date: request.date,
          time: request.time,
          durationMinutes: service.durationMinutes,
          priceCents: service.priceCents,
          priceFrom: service.priceFrom,
        };

        // Los correos no deshacen la cita: si fallan, queda registrada y visible en el panel.
        const emails = await Promise.allSettled([
          deps.mailer.send({
            to: sessionEmail,
            ...buildBookingReceivedEmail(booking, request.firstName),
          }),
          deps.mailer.send({
            to: deps.salonEmail,
            replyTo: sessionEmail,
            ...buildSalonBookingEmail(
              booking,
              { ...request, email: sessionEmail },
              deps.adminAppointmentUrl(result.id),
            ),
          }),
        ]);
        emails.forEach((outcome, index) => {
          if (outcome.status === "rejected") {
            deps.reportError(outcome.reason, {
              step: index === 0 ? "booking.emailCustomer" : "booking.emailSalon",
              appointmentId: result.id,
            });
          }
        });

        return { status: "created", booking };
      } catch (error) {
        deps.reportError(error, { step: "booking.create" });
        return { status: "error" };
      }
    },
  };
}

export type BookingService = ReturnType<typeof createBookingService>;
