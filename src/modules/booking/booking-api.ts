import { z } from "zod";

import { isValidPhone } from "@/modules/contact/contact-schema";
import { customerEmailSchema } from "@/modules/customer-auth/customer-auth-api";

import { isValidLocalDate, timeToMinutes } from "./zoned-time";

/** Contrato HTTP de las reservas, compartido por el navegador y el servidor. */

export const BOOKING_ENDPOINTS = {
  availability: "/api/bookings/availability",
  create: "/api/bookings",
} as const;

export const BOOKING_MAX_BODY_BYTES = 8 * 1024;
/** Días que se consultan de una vez (un mes de calendario cabe siempre). */
export const AVAILABILITY_MAX_DAYS = 42;
/** Citas futuras activas (pendientes o confirmadas) que puede tener una misma persona. */
export const MAX_UPCOMING_APPOINTMENTS = 3;

const slug = z.string().regex(/^[a-z0-9]+(?:-[a-z0-9]+)*$/);
const localDate = z.string().refine(isValidLocalDate, "Fecha no válida");
const localTime = z.string().refine((value) => timeToMinutes(value) !== null, "Hora no válida");

// ─── Disponibilidad ──────────────────────────────────────────────────────────────────────────

export const availabilityQuerySchema = z.object({
  service: slug,
  /** Profesional elegido; sin él, cualquiera que realice el servicio. */
  professional: slug.optional(),
  from: localDate,
  days: z.coerce.number().int().min(1).max(AVAILABILITY_MAX_DAYS),
});
export type AvailabilityQuery = z.infer<typeof availabilityQuerySchema>;

export const availabilityResponseSchema = z.discriminatedUnion("status", [
  z.object({
    status: z.literal("ok"),
    /** Primer y último día reservables. */
    window: z.object({ first: localDate, last: localDate }),
    /** Horas libres por día (solo los días consultados dentro de la ventana). */
    days: z.record(z.string(), z.array(z.string())),
  }),
  z.object({ status: z.enum(["invalid", "unavailable", "rateLimited", "error"]) }),
]);
export type AvailabilityResponse = z.infer<typeof availabilityResponseSchema>;

// ─── Datos del cliente (paso 6) ──────────────────────────────────────────────────────────────

const personName = (label: string) =>
  z
    .string()
    .trim()
    .min(2, `Escribe tu ${label} (al menos 2 caracteres).`)
    .max(60, `El ${label} no puede superar los 60 caracteres.`);

/** Mismo esquema en el formulario (React Hook Form) y en el servidor. */
export const customerDetailsSchema = z.object({
  firstName: personName("nombre"),
  lastName: personName("apellido"),
  email: customerEmailSchema,
  phone: z.string().trim().refine(isValidPhone, "Escribe un teléfono válido de al menos 9 cifras."),
  notes: z
    .string()
    .trim()
    .max(500, "Las observaciones no pueden superar los 500 caracteres.")
    .optional()
    .transform((value) => value || undefined),
  privacy: z
    .boolean()
    .refine((accepted) => accepted, "Debes aceptar la política de privacidad para reservar."),
});
export type CustomerDetailsInput = z.input<typeof customerDetailsSchema>;
export type CustomerDetails = z.output<typeof customerDetailsSchema>;

export const customerDetailsDefaults: CustomerDetailsInput = {
  firstName: "",
  lastName: "",
  email: "",
  phone: "",
  notes: "",
  privacy: false,
};

// ─── Crear la cita ───────────────────────────────────────────────────────────────────────────

/**
 * El correo NO viaja en la petición: es el de la sesión verificada (E-016). Así nadie puede
 * reservar a nombre de un correo que no es suyo.
 */
export const bookingRequestSchema = customerDetailsSchema.omit({ email: true }).extend({
  serviceSlug: slug,
  professionalSlug: slug.nullable(),
  date: localDate,
  time: localTime,
  /** Generada por el navegador al empezar: un doble envío no crea dos citas. */
  idempotencyKey: z.uuid(),
});
export type BookingRequest = z.input<typeof bookingRequestSchema>;

export const BOOKING_STATUSES = [
  "created",
  "invalid",
  /** Sin sesión verificada (o caducada): hay que volver a pedir el código. */
  "unauthenticated",
  /** La hora ya no está libre (otra persona la ha reservado antes). */
  "slotTaken",
  /** La persona ya tiene otra cita a esa hora. */
  "customerOverlap",
  "limitReached",
  "unavailable",
  "rateLimited",
  "error",
] as const;
export type BookingStatus = (typeof BOOKING_STATUSES)[number];

export const bookingSummarySchema = z.object({
  reference: z.string(),
  serviceName: z.string(),
  professionalName: z.string(),
  date: z.string(),
  time: z.string(),
  durationMinutes: z.number(),
  priceCents: z.number(),
  priceFrom: z.boolean(),
});
export type BookingSummary = z.infer<typeof bookingSummarySchema>;

export const bookingResponseSchema = z.object({
  status: z.enum(BOOKING_STATUSES),
  booking: bookingSummarySchema.optional(),
});
export type BookingResponse = z.infer<typeof bookingResponseSchema>;

/** Referencia corta y legible de una cita (primeros caracteres de su id). */
export function bookingReference(id: string): string {
  return id.slice(0, 8).toUpperCase();
}
