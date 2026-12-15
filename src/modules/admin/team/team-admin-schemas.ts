import { z } from "zod";

import { isValidLocalDate } from "@/modules/booking/zoned-time";

import { PROFESSIONAL_IMAGE_PREFIXES } from "../catalog/catalog-admin-schemas";
import { checkbox, intField, optionalText, requiredText, timeToMinutes } from "../form-helpers";
import { isImageKey } from "@/content/images";

/** Validación de los profesionales en el panel (Fase 8, E-030). */

export const professionalSchema = z.object({
  name: requiredText(80, "Nombre"),
  specialty: requiredText(80, "Especialidad"),
  bio: requiredText(600, "Presentación"),
  yearsOfExperience: intField(0, 60, "Años de experiencia"),
  imageKey: z
    .string()
    .refine(
      (value) =>
        isImageKey(value) && PROFESSIONAL_IMAGE_PREFIXES.some((prefix) => value.startsWith(prefix)),
      "Elige una foto de la lista.",
    ),
  sortOrder: intField(0, 999, "Orden"),
  active: checkbox,
  serviceIds: z.array(z.uuid()).max(100),
});

export type ProfessionalInput = z.infer<typeof professionalSchema>;

export function readProfessionalForm(formData: FormData) {
  return professionalSchema.safeParse({
    name: formData.get("name"),
    specialty: formData.get("specialty"),
    bio: formData.get("bio"),
    yearsOfExperience: formData.get("yearsOfExperience"),
    imageKey: formData.get("imageKey"),
    sortOrder: formData.get("sortOrder"),
    active: formData.get("active"),
    serviceIds: formData.getAll("serviceIds"),
  });
}

const localDate = z.string().refine(isValidLocalDate, "Fecha no válida.");
const clock = z.string().refine((value) => timeToMinutes(value) !== null, "Hora no válida.");

/** Ausencia de un profesional: un día completo o un tramo de horas (en la hora del salón). */
export const timeOffSchema = z
  .object({
    startDate: localDate,
    endDate: localDate,
    allDay: checkbox,
    startTime: z.string().optional(),
    endTime: z.string().optional(),
    reason: optionalText(120, "Motivo"),
  })
  .superRefine((value, context) => {
    if (value.endDate < value.startDate) {
      context.addIssue({ code: "custom", message: "La fecha de fin es anterior a la de inicio." });
    }
    if (!value.allDay) {
      if (!clock.safeParse(value.startTime).success || !clock.safeParse(value.endTime).success) {
        context.addIssue({ code: "custom", message: "Indica la hora de inicio y de fin." });
      } else if (
        value.startDate === value.endDate &&
        timeToMinutes(value.endTime!)! <= timeToMinutes(value.startTime!)!
      ) {
        context.addIssue({ code: "custom", message: "La hora de fin debe ser posterior." });
      }
    }
  });

export function readTimeOffForm(formData: FormData) {
  return timeOffSchema.safeParse({
    startDate: formData.get("startDate"),
    endDate: formData.get("endDate") || formData.get("startDate"),
    allDay: formData.get("allDay"),
    startTime: formData.get("startTime") ?? undefined,
    endTime: formData.get("endTime") ?? undefined,
    reason: formData.get("reason"),
  });
}
