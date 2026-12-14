import { z } from "zod";

import { contactSchema } from "./contact-schema";

/** Contrato HTTP de `POST /api/contact`, compartido por el navegador y el servidor. */

export const CONTACT_ENDPOINT = "/api/contact";

/** Tamaño máximo del cuerpo (los campos de texto suman unos 2 KB como máximo). */
export const CONTACT_MAX_BODY_BYTES = 16 * 1024;

/**
 * Cuerpo de la petición: los datos del formulario más el token anti-bots. El campo trampa se acepta
 * con cualquier valor para descartar a los bots en silencio (si se rechazara con un error, el bot
 * sabría que lo han detectado).
 */
export const contactRequestBodySchema = contactSchema.extend({
  website: z.string().max(500).optional(),
  /** Obligatorio en la web; la app nativa no lo envía (E-021, D1). */
  turnstileToken: z.string().min(1).max(2048).optional(),
});

export type ContactRequestBody = z.input<typeof contactRequestBodySchema>;

/** Estados que devuelve la API (la interfaz los convierte en mensajes). */
export const CONTACT_RESPONSE_STATUSES = [
  "success",
  "invalid",
  "rateLimited",
  "verificationFailed",
  "error",
] as const;

export type ContactResponseStatus = (typeof CONTACT_RESPONSE_STATUSES)[number];

export const contactResponseSchema = z.object({ status: z.enum(CONTACT_RESPONSE_STATUSES) });
