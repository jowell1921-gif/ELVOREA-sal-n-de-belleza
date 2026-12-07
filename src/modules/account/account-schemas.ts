import { z } from "zod";

import { customerDetailsSchema } from "@/modules/booking/booking-api";
import { isValidLocalDate } from "@/modules/booking/zoned-time";

/** Ruta del área de cliente. */
export const ACCOUNT_PATH = "/mi-cuenta" as const;

/** Fecha de nacimiento opcional (solo para el detalle de cumpleaños). Vacía = no la indica. */
const birthDate = z
  .string()
  .trim()
  .optional()
  .transform((value) => value || undefined)
  .refine(
    (value) =>
      value === undefined ||
      (isValidLocalDate(value) &&
        value >= "1900-01-01" &&
        value <= new Date().toISOString().slice(0, 10)),
    "Escribe una fecha de nacimiento válida.",
  );

/** Mismas reglas que el formulario de reserva para nombre, apellidos y teléfono. */
export const profileSchema = customerDetailsSchema
  .pick({ firstName: true, lastName: true, phone: true })
  .extend({ birthDate });
export type ProfileInput = z.input<typeof profileSchema>;

export const appointmentIdSchema = z.object({ id: z.uuid() });

/** Casillas de confirmación: solo valen si se marcan. */
export const confirmationSchema = z.object({ confirm: z.literal("on") });
