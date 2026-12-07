import { hasSameOrigin, isJsonRequest, jsonResponse } from "@/lib/server/http";
import type { ErrorContext } from "@/lib/server/observability";
import { getClientIp, readJsonBody } from "@/lib/server/request";
import { readSessionToken } from "@/modules/customer-auth/session-cookie";

import { BOOKING_MAX_BODY_BYTES, type BookingStatus } from "./booking-api";
import type { BookingService } from "./booking-service";

const BOOKING_HTTP_STATUS: Record<BookingStatus, number> = {
  created: 201,
  invalid: 400,
  unauthenticated: 401,
  slotTaken: 409,
  customerOverlap: 409,
  limitReached: 422,
  unavailable: 404,
  rateLimited: 429,
  error: 500,
};

const AVAILABILITY_HTTP_STATUS = {
  ok: 200,
  invalid: 400,
  unavailable: 404,
  rateLimited: 429,
  error: 500,
};

/** Manejadores HTTP de las reservas: solo transporte; las reglas están en el servicio. */
export function createBookingHandlers(options: {
  getService: () => BookingService;
  /** Correo verificado de la sesión de la cookie, o `null`. */
  getSessionEmail: (token: string | undefined) => Promise<string | null>;
  siteUrl: string;
  reportError: (error: unknown, context?: ErrorContext) => void;
}) {
  return {
    async availability(request: Request): Promise<Response> {
      const url = new URL(request.url);
      try {
        const { retryAfter, ...result } = await options.getService().getAvailability({
          query: Object.fromEntries(url.searchParams),
          ip: getClientIp(request.headers),
        });
        return jsonResponse(result, AVAILABILITY_HTTP_STATUS[result.status], {
          ...(retryAfter ? { "Retry-After": String(retryAfter) } : {}),
        });
      } catch (error) {
        options.reportError(error, { step: "booking.availability.handler" });
        return jsonResponse({ status: "error" }, 500);
      }
    },

    async create(request: Request): Promise<Response> {
      const respond = (status: BookingStatus, extra: object = {}, retryAfter?: number) =>
        jsonResponse({ status, ...extra }, BOOKING_HTTP_STATUS[status], {
          ...(retryAfter ? { "Retry-After": String(retryAfter) } : {}),
        });

      // Usa la cookie de sesión: solo desde la propia web (CSRF).
      if (!hasSameOrigin(request.headers, options.siteUrl, request.url)) return respond("invalid");
      if (!isJsonRequest(request.headers)) return respond("invalid");
      const body = await readJsonBody(request, BOOKING_MAX_BODY_BYTES);
      if (body === undefined) return respond("invalid");

      try {
        const sessionEmail = await options.getSessionEmail(readSessionToken(request.headers));
        const result = await options.getService().createBooking({
          body,
          sessionEmail,
          ip: getClientIp(request.headers),
        });
        return respond(
          result.status,
          result.booking ? { booking: result.booking } : {},
          result.retryAfter,
        );
      } catch (error) {
        options.reportError(error, { step: "booking.create.handler" });
        return respond("error");
      }
    },
  };
}
