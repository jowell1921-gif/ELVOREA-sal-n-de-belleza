import { z } from "zod";

/** Validación de los formularios de acceso al panel (compartida por acciones y pruebas). */

export const loginSchema = z.object({
  email: z.string().trim().toLowerCase().pipe(z.email()).pipe(z.string().max(254)),
  password: z.string().min(1).max(256),
});

/** Código de 6 dígitos de la app de autenticación (TOTP). Se ignoran espacios intermedios. */
export const totpCodeSchema = z
  .string()
  .transform((value) => value.replace(/\s+/g, ""))
  .pipe(z.string().regex(/^\d{6}$/));

export const mfaVerifySchema = z.object({
  factorId: z.uuid(),
  code: totpCodeSchema,
});

/** Política de contraseñas del panel: larga antes que compleja (recomendación NIST SP 800-63B). */
export const PASSWORD_MIN_LENGTH = 12;

export const changePasswordSchema = z
  .object({
    password: z.string().min(PASSWORD_MIN_LENGTH).max(256),
    confirmation: z.string(),
  })
  .refine((value) => value.password === value.confirmation, { path: ["confirmation"] });

/** Estado que devuelven las acciones de formulario al cliente. Solo mensajes ya preparados. */
export type FormActionState = { ok: boolean; message?: string } | null;
