import { z } from "zod";

import { imageRegistry } from "./images";

/**
 * Galería de la demo. Las imágenes se generan con IA (IMAGE_ASSETS.md): NO son trabajos reales del
 * salón, y la página lo indica.
 */
export const galleryCategories = [
  { slug: "peinados", label: "Peinados" },
  { slug: "cortes", label: "Cortes" },
  { slug: "coloraciones", label: "Coloraciones" },
  { slug: "unas", label: "Uñas" },
  { slug: "tratamientos", label: "Tratamientos" },
  { slug: "transformaciones", label: "Transformaciones" },
] as const;

export type GalleryCategorySlug = (typeof galleryCategories)[number]["slug"];

const categorySlugs = galleryCategories.map((category) => category.slug) as [
  GalleryCategorySlug,
  ...GalleryCategorySlug[],
];

const galleryItemSchema = z.object({
  imageKey: z.string().refine((key) => Object.hasOwn(imageRegistry, key), "Imagen no registrada"),
  category: z.enum(categorySlugs),
  /** Pie de foto visible en la vista ampliada. */
  caption: z.string().min(1),
});

export type GalleryItem = z.infer<typeof galleryItemSchema>;

export const galleryItems = z.array(galleryItemSchema).parse([
  { imageKey: "gallery.01", category: "cortes", caption: "Bob con ondas suaves y nuca limpia" },
  { imageKey: "gallery.02", category: "cortes", caption: "Degradado bajo con barba perfilada" },
  { imageKey: "gallery.03", category: "unas", caption: "Semipermanente en tono arena" },
  {
    imageKey: "gallery.04",
    category: "coloraciones",
    caption: "Balayage cobrizo sobre melena larga",
  },
  { imageKey: "gallery.05", category: "peinados", caption: "Recogido bajo para invitada de boda" },
  { imageKey: "gallery.06", category: "coloraciones", caption: "Rubio frío con raíz difuminada" },
  { imageKey: "gallery.07", category: "peinados", caption: "Ondas al agua para evento de noche" },
  { imageKey: "gallery.08", category: "unas", caption: "Manicura francesa en almendra corta" },
  {
    imageKey: "gallery.09",
    category: "tratamientos",
    caption: "Brillo tras un ritual de hidratación",
  },
  { imageKey: "gallery.10", category: "tratamientos", caption: "Lifting de pestañas natural" },
  {
    imageKey: "gallery.11",
    category: "transformaciones",
    caption: "De melena larga a pixie texturizado (antes y después)",
  },
  {
    imageKey: "gallery.12",
    category: "transformaciones",
    caption: "De castaño oscuro a balayage miel (antes y después)",
  },
]);
