import { z } from "zod";

/**
 * Esquema del formulario de contacto. Es el MISMO en el navegador (React Hook Form) y, desde la
 * Fase 3, en el servidor (Route Handler): una sola definición de las reglas.
 */

/** Teléfono español o internacional: dígitos, espacios, guiones y «+» inicial; al menos 9 cifras. */
const phonePattern = /^\+?[\d\s-]{9,20}$/;

/** Regla compartida con la reserva (src/modules/booking/booking-api.ts). */
export function isValidPhone(value: string): boolean {
  return phonePattern.test(value) && value.replace(/\D/g, "").length >= 9;
}

export const contactTopics = [
  { value: "servicios", label: "Información sobre servicios" },
  { value: "citas", label: "Una cita ya reservada" },
  { value: "beauty-club", label: "Beauty Club" },
  { value: "otro", label: "Otro motivo" },
] as const;

const topicValues = contactTopics.map((topic) => topic.value) as [
  (typeof contactTopics)[number]["value"],
  ...(typeof contactTopics)[number]["value"][],
];

export const contactSchema = z.object({
  name: z
    .string()
    .trim()
    .min(2, "Escribe tu nombre (al menos 2 caracteres).")
    .max(80, "El nombre no puede superar los 80 caracteres."),
  email: z
    .string()
    .trim()
    .pipe(z.email("Escribe un correo electrónico válido, p. ej. nombre@correo.es.")),
  phone: z
    .string()
    .trim()
    .refine(
      (value) => value === "" || isValidPhone(value),
      "Escribe un teléfono válido de al menos 9 cifras, o déjalo vacío.",
    ),
  topic: z.enum(topicValues, { error: "Elige un motivo de contacto." }),
  message: z
    .string()
    .trim()
    .min(10, "Cuéntanos un poco más (al menos 10 caracteres).")
    .max(1500, "El mensaje no puede superar los 1500 caracteres."),
  privacy: z
    .boolean()
    .refine(
      (accepted) => accepted,
      "Debes aceptar la política de privacidad para enviar el mensaje.",
    ),
  /** Campo trampa anti-spam: invisible para personas, los bots suelen rellenarlo. Debe ir vacío. */
  website: z.string().max(0),
});

export type ContactInput = z.input<typeof contactSchema>;
export type ContactData = z.output<typeof contactSchema>;

export const contactDefaults: ContactInput = {
  name: "",
  email: "",
  phone: "",
  topic: "servicios",
  message: "",
  privacy: false,
  website: "",
};
