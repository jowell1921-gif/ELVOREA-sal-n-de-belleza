import { z } from "zod";

import { isValidLocalDate } from "@/modules/booking/zoned-time";

import { intField, optionalText, requiredText } from "../form-helpers";

/** Validación de «Configuración» y «Horarios» en el panel (Fase 8, E-030). */

/** Intervalos entre horas de inicio que ofrece la reserva (minutos). */
export const SLOT_INTERVALS = [5, 10, 15, 20, 30, 60] as const;

const coordinate = (min: number, max: number, label: string) =>
  z.coerce
    .number({ error: `${label}: escribe un número.` })
    .min(min, `${label}: fuera de rango.`)
    .max(max, `${label}: fuera de rango.`);

export const settingsSchema = z.object({
  street: requiredText(120, "Calle"),
  postalCode: z
    .string()
    .trim()
    .regex(/^\d{5}$/, "Código postal: 5 cifras."),
  city: requiredText(60, "Ciudad"),
  region: requiredText(60, "Provincia o comunidad"),
  country: z
    .string()
    .trim()
    .regex(/^[A-Z]{2}$/, "País: código de 2 letras, como ES."),
  phone: requiredText(30, "Teléfono"),
  whatsapp: requiredText(30, "WhatsApp"),
  email: z.email("Correo: escribe una dirección válida.").max(120),
  latitude: coordinate(-90, 90, "Latitud"),
  longitude: coordinate(-180, 180, "Longitud"),
  bookingLeadMinutes: intField(0, 2880, "Antelación mínima"),
  bookingHorizonDays: intField(1, 365, "Días de reserva"),
  slotIntervalMinutes: z.coerce
    .number()
    .refine(
      (value) => (SLOT_INTERVALS as readonly number[]).includes(value),
      "Intervalo: elige uno de la lista.",
    ),
  customerCancellationHours: intField(0, 168, "Antelación para anular"),
  legalHolderName: optionalText(120, "Titular"),
  legalTaxId: optionalText(20, "NIF"),
  legalPostalAddress: optionalText(200, "Domicilio"),
  legalEmail: z.preprocess(
    (value) => (typeof value === "string" && value.trim() === "" ? null : value),
    z.email("Correo legal: escribe una dirección válida.").max(120).nullable(),
  ),
});

export type SettingsInput = z.infer<typeof settingsSchema>;

const FIELDS = Object.keys(settingsSchema.shape) as (keyof SettingsInput)[];

export function readSettingsForm(formData: FormData) {
  return settingsSchema.safeParse(
    Object.fromEntries(
      FIELDS.map((field) => {
        const value = formData.get(field);
        // Coordenadas con coma decimal («40,4168»).
        return [
          field,
          (field === "latitude" || field === "longitude") && typeof value === "string"
            ? value.replace(",", ".")
            : value,
        ];
      }),
    ),
  );
}

export const closureSchema = z.object({
  date: z.string().refine(isValidLocalDate, "Fecha no válida."),
  reason: optionalText(120, "Motivo"),
});
