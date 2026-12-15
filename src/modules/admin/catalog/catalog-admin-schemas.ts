import { z } from "zod";

import { imageRegistry, isImageKey } from "@/content/images";

import { checkbox, intField, priceField, requiredText } from "../form-helpers";

/**
 * Validación de la carta en el panel (Fase 8, E-030). Los slugs se generan al crear y no cambian
 * después: las URL públicas y las reservas enlazadas siguen funcionando.
 */

const imageKey = (prefixes: readonly string[]) =>
  z
    .string()
    .refine(
      (value) => isImageKey(value) && prefixes.some((prefix) => value.startsWith(prefix)),
      "Elige una foto de la lista.",
    );

/** Fotos que se pueden asignar a una categoría (registro de imágenes, E-007). */
export const CATEGORY_IMAGE_PREFIXES = ["services.", "gallery.", "salon.", "beauty."] as const;
/** Fotos que se pueden asignar a un profesional. */
export const PROFESSIONAL_IMAGE_PREFIXES = ["team.", "gallery."] as const;

export function imageOptions(prefixes: readonly string[]) {
  return Object.entries(imageRegistry)
    .filter(([key]) => prefixes.some((prefix) => key.startsWith(prefix)))
    .map(([key, entry]) => ({ value: key, label: `${key} · ${entry.alt}` }));
}

export const categorySchema = z.object({
  name: requiredText(60, "Nombre"),
  description: requiredText(300, "Descripción"),
  imageKey: imageKey(CATEGORY_IMAGE_PREFIXES),
  sortOrder: intField(0, 999, "Orden"),
  active: checkbox,
});

export const serviceSchema = z.object({
  categoryId: z.uuid("Elige una categoría."),
  name: requiredText(80, "Nombre"),
  description: requiredText(300, "Descripción"),
  durationMinutes: intField(5, 600, "Duración").refine(
    (value) => value % 5 === 0,
    "Duración: en múltiplos de 5 minutos.",
  ),
  bufferMinutes: intField(0, 120, "Preparación").refine(
    (value) => value % 5 === 0,
    "Preparación: en múltiplos de 5 minutos.",
  ),
  priceCents: priceField,
  priceFrom: checkbox,
  featured: checkbox,
  active: checkbox,
  sortOrder: intField(0, 999, "Orden"),
  professionalIds: z.array(z.uuid()).max(50),
});

export type CategoryInput = z.infer<typeof categorySchema>;
export type ServiceInput = z.infer<typeof serviceSchema>;

export function readCategoryForm(formData: FormData) {
  return categorySchema.safeParse({
    name: formData.get("name"),
    description: formData.get("description"),
    imageKey: formData.get("imageKey"),
    sortOrder: formData.get("sortOrder"),
    active: formData.get("active"),
  });
}

export function readServiceForm(formData: FormData) {
  return serviceSchema.safeParse({
    categoryId: formData.get("categoryId"),
    name: formData.get("name"),
    description: formData.get("description"),
    durationMinutes: formData.get("durationMinutes"),
    bufferMinutes: formData.get("bufferMinutes"),
    priceCents: formData.get("price"),
    priceFrom: formData.get("priceFrom"),
    featured: formData.get("featured"),
    active: formData.get("active"),
    sortOrder: formData.get("sortOrder"),
    professionalIds: formData.getAll("professionalIds"),
  });
}

export const idSchema = z.uuid();
