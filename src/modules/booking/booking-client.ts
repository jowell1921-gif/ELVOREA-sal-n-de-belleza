import {
  CUSTOMER_AUTH_ENDPOINTS,
  customerSessionSchema,
  requestCodeResponseSchema,
  verifyCodeResponseSchema,
  type CustomerSessionView,
  type RequestCodeStatus,
  type VerifyCodeStatus,
} from "@/modules/customer-auth/customer-auth-api";

import {
  availabilityResponseSchema,
  BOOKING_ENDPOINTS,
  bookingResponseSchema,
  type AvailabilityResponse,
  type BookingRequest,
  type BookingResponse,
} from "./booking-api";

/**
 * Llamadas del navegador a la API de reservas y de acceso. Cualquier respuesta inesperada o fallo
 * de red se convierte en `error`: la interfaz nunca se queda colgada.
 */
export interface BookingApiClient {
  availability(params: {
    service: string;
    professional: string | null;
    from: string;
    days: number;
  }): Promise<AvailabilityResponse>;
  session(): Promise<CustomerSessionView>;
  requestCode(email: string, turnstileToken: string): Promise<RequestCodeStatus>;
  verifyCode(email: string, code: string): Promise<VerifyCodeStatus>;
  signOut(): Promise<void>;
  createBooking(request: BookingRequest): Promise<BookingResponse>;
}

async function postJson(url: string, body: unknown): Promise<unknown> {
  const response = await fetch(url, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify(body),
  });
  return response.json();
}

export const bookingApiClient: BookingApiClient = {
  async availability({ service, professional, from, days }) {
    try {
      const params = new URLSearchParams({ service, from, days: String(days) });
      if (professional) params.set("professional", professional);
      const response = await fetch(`${BOOKING_ENDPOINTS.availability}?${params}`);
      const parsed = availabilityResponseSchema.safeParse(await response.json());
      return parsed.success ? parsed.data : { status: "error" };
    } catch {
      return { status: "error" };
    }
  },

  async session() {
    try {
      const response = await fetch(CUSTOMER_AUTH_ENDPOINTS.session, { cache: "no-store" });
      const parsed = customerSessionSchema.safeParse(await response.json());
      return parsed.success ? parsed.data : { authenticated: false };
    } catch {
      return { authenticated: false };
    }
  },

  async requestCode(email, turnstileToken) {
    try {
      const parsed = requestCodeResponseSchema.safeParse(
        await postJson(CUSTOMER_AUTH_ENDPOINTS.requestCode, { email, turnstileToken }),
      );
      return parsed.success ? parsed.data.status : "error";
    } catch {
      return "error";
    }
  },

  async verifyCode(email, code) {
    try {
      const parsed = verifyCodeResponseSchema.safeParse(
        await postJson(CUSTOMER_AUTH_ENDPOINTS.verifyCode, { email, code }),
      );
      return parsed.success ? parsed.data.status : "error";
    } catch {
      return "error";
    }
  },

  async signOut() {
    try {
      await postJson(CUSTOMER_AUTH_ENDPOINTS.signOut, {});
    } catch {
      // Sin red, la cookie caducará sola; la interfaz vuelve igualmente al formulario.
    }
  },

  async createBooking(request) {
    try {
      const parsed = bookingResponseSchema.safeParse(
        await postJson(BOOKING_ENDPOINTS.create, request),
      );
      return parsed.success ? parsed.data : { status: "error" };
    } catch {
      return { status: "error" };
    }
  },
};
