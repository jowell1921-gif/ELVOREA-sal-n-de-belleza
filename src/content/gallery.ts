import { z } from "zod";

import { imageRegistry } from "./images";

/**
 * Galería de la demo: imágenes generadas con IA y fotografías de banco libre (IMAGE_ASSETS.md). NO
 * son trabajos reales del salón, y la página lo indica.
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
  {
    imageKey: "gallery.01",
    category: "coloraciones",
    caption: "Mechas rubias sobre melena al hombro",
  },
  { imageKey: "gallery.02", category: "cortes", caption: "Degradado bajo con barba perfilada" },
  {
    imageKey: "gallery.03",
    category: "peinados",
    caption: "Melena larga con ondas y mucho brillo",
  },
  { imageKey: "gallery.04", category: "tratamientos", caption: "Lavado con masaje capilar" },
  { imageKey: "gallery.05", category: "peinados", caption: "Trenzas de raíz largas" },
  {
    imageKey: "gallery.06",
    category: "peinados",
    caption: "Preparación del peinado frente al espejo",
  },
  { imageKey: "gallery.07", category: "cortes", caption: "Ajuste de un bob corto y rubio" },
  {
    imageKey: "gallery.08",
    category: "cortes",
    caption: "Revisión de la media melena antes del corte",
  },
  {
    imageKey: "gallery.09",
    category: "peinados",
    caption: "Recogido en el tocador, con luz de aro",
  },
]);
