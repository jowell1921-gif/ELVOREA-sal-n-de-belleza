import { z } from "zod";

/**
 * Esquemas del contenido del salón. Todo el contenido de `src/content/` se valida con ellos al
 * cargarse: un error (precio negativo, profesional inexistente…) rompe la compilación en lugar
 * de llegar a la web. En la Fase 3 estos mismos esquemas validarán el seed de la base de datos.
 */

const slug = z
  .string()
  .regex(/^[a-z0-9]+(?:-[a-z0-9]+)*$/, "El slug solo admite minúsculas, números y guiones");

/** Hora en formato HH:MM (24 h). */
const time = z.string().regex(/^([01]\d|2[0-3]):[0-5]\d$/, "Formato de hora HH:MM");

export const weekdaySchema = z.enum([
  "monday",
  "tuesday",
  "wednesday",
  "thursday",
  "friday",
  "saturday",
  "sunday",
]);

export const openingHoursSchema = z
  .object({
    day: weekdaySchema,
    /** Tramos del día; vacío = cerrado. Admite jornada partida. */
    ranges: z.array(z.object({ opens: time, closes: time })),
  })
  .refine((entry) => entry.ranges.every((range) => range.opens < range.closes), {
    message: "Cada tramo debe abrir antes de cerrar",
  });

export const salonSchema = z.object({
  name: z.string().min(1),
  /** Siempre true en esta demo: activa los avisos de contenido ficticio. */
  isDemo: z.boolean(),
  description: z.string().min(1),
  address: z.object({
    street: z.string().min(1),
    postalCode: z.string().min(1),
    city: z.string().min(1),
    region: z.string().min(1),
    country: z.string().min(1),
  }),
  /** Se muestran como texto: en la demo no enlazan a números reales (E-002). */
  phoneDisplay: z.string().min(1),
  whatsappDisplay: z.string().min(1),
  email: z.email(),
  /** Coordenadas para el mapa y los datos estructurados. */
  geo: z.object({
    latitude: z.number().min(-90).max(90),
    longitude: z.number().min(-180).max(180),
  }),
  /** Rango de precios orientativo para Schema.org («€», «€€», «€€€»). */
  priceRange: z.enum(["€", "€€", "€€€"]),
  timezone: z.string().min(1),
  openingHours: z.array(openingHoursSchema).length(7),
});

export const professionalSchema = z.object({
  slug,
  name: z.string().min(1),
  specialty: z.string().min(1),
  bio: z.string().min(1),
  yearsOfExperience: z.number().int().nonnegative(),
  imageKey: z.string().min(1),
});

export const serviceCategorySchema = z.object({
  slug,
  name: z.string().min(1),
  description: z.string().min(1),
  imageKey: z.string().min(1),
});

export const serviceSchema = z.object({
  slug,
  categorySlug: slug,
  name: z.string().min(1),
  description: z.string().min(1),
  durationMinutes: z.number().int().positive().multipleOf(5),
  /** Precio en céntimos para evitar errores de redondeo. */
  priceCents: z.number().int().positive(),
  /** true = precio orientativo «desde» (depende de largo, técnica…). */
  priceFrom: z.boolean(),
  professionalSlugs: z.array(slug).min(1),
  featured: z.boolean(),
});

export const testimonialSchema = z.object({
  id: slug,
  author: z.string().min(1),
  quote: z.string().min(1).max(320),
  serviceSlug: slug,
});

export type Weekday = z.infer<typeof weekdaySchema>;
export type OpeningHours = z.infer<typeof openingHoursSchema>;
export type Salon = z.infer<typeof salonSchema>;
export type Professional = z.infer<typeof professionalSchema>;
export type ServiceCategory = z.infer<typeof serviceCategorySchema>;
export type Service = z.infer<typeof serviceSchema>;
export type Testimonial = z.infer<typeof testimonialSchema>;
