import { z } from "zod";

import { CLUB_TIER_CODES } from "@/content/club";

/** Casilla de formulario: «on» si está marcada, ausente si no. */
const checkbox = z
  .union([z.literal("on"), z.null(), z.undefined()])
  .transform((value) => value === "on");

const integer = (min: number, max: number, message: string) =>
  z.coerce.number().int(message).min(min, message).max(max, message);

/** Programa y antelación para anular desde «Mi cuenta» (D3). Límites = CHECK de la base de datos. */
export const programSchema = z.object({
  windowMonths: integer(1, 60, "La ventana debe estar entre 1 y 60 meses."),
  active: checkbox,
  cancellationHours: integer(0, 168, "La antelación debe estar entre 0 y 168 horas."),
});

const tierSchema = z.object({
  code: z.enum(CLUB_TIER_CODES),
  name: z
    .string()
    .trim()
    .min(1, "Cada nivel necesita un nombre.")
    .max(40, "Nombre demasiado largo."),
  description: z
    .string()
    .trim()
    .min(1, "Cada nivel necesita una descripción.")
    .max(300, "La descripción admite 300 caracteres."),
  minVisits: integer(0, 100, "Las visitas deben ser un número entre 0 y 100."),
});

/**
 * Los tres niveles se guardan juntos: los umbrales tienen que crecer estrictamente en el orden del
 * programa (Essential < Premium < VIP) o el cálculo dejaría niveles inalcanzables.
 */
export const tiersSchema = z
  .array(tierSchema)
  .length(CLUB_TIER_CODES.length)
  .refine(
    (tiers) => tiers.every((tier, index) => tier.code === CLUB_TIER_CODES[index]),
    "Los niveles no son válidos.",
  )
  .refine(
    (tiers) =>
      tiers.every((tier, index) => index === 0 || tier.minVisits > tiers[index - 1]!.minVisits),
    "Cada nivel debe pedir más visitas que el anterior.",
  );

const benefitText = {
  title: z
    .string()
    .trim()
    .min(1, "Escribe el título del beneficio.")
    .max(80, "Título demasiado largo."),
  description: z
    .string()
    .trim()
    .min(1, "Describe el beneficio.")
    .max(300, "La descripción admite 300 caracteres."),
};

export const createBenefitSchema = z.object({ tierCode: z.enum(CLUB_TIER_CODES), ...benefitText });

export const updateBenefitSchema = z.object({
  id: z.uuid(),
  ...benefitText,
  status: z.enum(["DRAFT", "APPROVED"]),
});

export const benefitIdSchema = z.object({ id: z.uuid() });

/** Lee del formulario los campos `tier-<CODE>-<campo>` de los tres niveles. */
export function readTiersForm(formData: FormData) {
  return CLUB_TIER_CODES.map((code) => ({
    code,
    name: formData.get(`tier-${code}-name`),
    description: formData.get(`tier-${code}-description`),
    minVisits: formData.get(`tier-${code}-minVisits`),
  }));
}
