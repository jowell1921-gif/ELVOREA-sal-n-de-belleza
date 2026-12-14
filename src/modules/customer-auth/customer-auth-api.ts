import { z } from "zod";

/**
 * Contrato HTTP del acceso de clientes con código por correo (E-016), compartido por el navegador y
 * el servidor.
 */

export const CUSTOMER_AUTH_ENDPOINTS = {
  requestCode: "/api/customer/code",
  verifyCode: "/api/customer/verify",
  session: "/api/customer/session",
  signOut: "/api/customer/sign-out",
} as const;

export const CUSTOMER_AUTH_MAX_BODY_BYTES = 8 * 1024;

/** Longitud del código de acceso y minutos de validez. */
export const LOGIN_CODE_LENGTH = 6;
export const LOGIN_CODE_TTL_MINUTES = 10;

/** Correo normalizado: sin espacios alrededor y en minúsculas (es la identidad del cliente). */
export const customerEmailSchema = z
  .string()
  .trim()
  .max(254, "El correo es demasiado largo.")
  .pipe(z.email("Escribe un correo electrónico válido, p. ej. nombre@correo.es."))
  .transform((email) => email.toLowerCase());

export const requestCodeBodySchema = z.object({
  email: customerEmailSchema,
  /** Obligatorio en la web; la app nativa no lo envía (E-021, D1: límites más estrictos). */
  turnstileToken: z.string().min(1).max(2048).optional(),
  /** Campo trampa anti-spam (ver el formulario de contacto). */
  website: z.string().max(500).optional(),
});

export const verifyCodeBodySchema = z.object({
  email: customerEmailSchema,
  code: z
    .string()
    .transform((value) => value.replace(/\s/g, ""))
    .pipe(z.string().regex(/^\d{6}$/, "El código tiene 6 cifras.")),
});

export const REQUEST_CODE_STATUSES = [
  "sent",
  "invalid",
  "rateLimited",
  "verificationFailed",
  "error",
] as const;
export type RequestCodeStatus = (typeof REQUEST_CODE_STATUSES)[number];
export const requestCodeResponseSchema = z.object({ status: z.enum(REQUEST_CODE_STATUSES) });

export const VERIFY_CODE_STATUSES = [
  "verified",
  "invalid",
  /** Código incorrecto: quedan intentos. */
  "wrongCode",
  /** No hay código vigente (caducado, usado o agotados los intentos): hay que pedir otro. */
  "expired",
  "rateLimited",
  "error",
] as const;
export type VerifyCodeStatus = (typeof VERIFY_CODE_STATUSES)[number];
export const verifyCodeResponseSchema = z.object({ status: z.enum(VERIFY_CODE_STATUSES) });

/** Datos de la sesión que ve el navegador: el correo verificado y, si ya reservó, su ficha. */
export const customerSessionSchema = z.object({
  authenticated: z.boolean(),
  email: z.string().optional(),
  profile: z
    .object({ firstName: z.string(), lastName: z.string(), phone: z.string() })
    .nullable()
    .optional(),
});
export type CustomerSessionView = z.infer<typeof customerSessionSchema>;
