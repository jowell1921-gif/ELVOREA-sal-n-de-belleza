import "server-only";

import { siteUrl } from "@/lib/env";
import { getPrisma } from "@/lib/server/db";
import { getServerEnv } from "@/lib/server/env";
import { hashIp } from "@/lib/server/hashing";
import { reportError } from "@/lib/server/observability";
import type { RateLimitRule } from "@/lib/server/rate-limit";
import { getMailer, getRateLimiter } from "@/lib/server/services";
import { adminAppointmentHref } from "@/modules/admin/paths";
import { getCustomerAuthService } from "@/modules/customer-auth/server";

import { createBookingHandlers } from "./booking-http";
import { createPrismaBookingRepository } from "./booking-repository";
import { createBookingService, type BookingService } from "./booking-service";

export const BOOKING_RATE_LIMITS = {
  availability: { name: "booking:availability", requests: 60, windowSeconds: 60 },
  /** Por correo de la sesión y por IP (claves distintas en el mismo contador). */
  create: { name: "booking:create", requests: 10, windowSeconds: 60 * 60 },
} satisfies Record<string, RateLimitRule>;

let service: BookingService | undefined;

export function getBookingService(): BookingService {
  if (service) return service;
  const env = getServerEnv();
  service = createBookingService({
    repository: createPrismaBookingRepository(getPrisma()),
    mailer: getMailer(),
    salonEmail: env.SALON_NOTIFICATION_EMAIL ?? "desarrollo@localhost",
    adminAppointmentUrl: (id) => new URL(adminAppointmentHref(id), siteUrl).toString(),
    availabilityRateLimiter: getRateLimiter(BOOKING_RATE_LIMITS.availability),
    bookingRateLimiter: getRateLimiter(BOOKING_RATE_LIMITS.create),
    hashIp: (ip) => hashIp(ip, env.IP_HASH_SECRET),
    reportError,
  });
  return service;
}

export const bookingHandlers = createBookingHandlers({
  getService: getBookingService,
  getSessionEmail: (token) => getCustomerAuthService().getSessionEmail(token),
  siteUrl: siteUrl.origin,
  reportError,
});
