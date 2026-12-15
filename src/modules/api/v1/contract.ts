import { z } from "zod";

import { advisorRequestSchema } from "@/modules/advisor/advisor-schemas";

import { CLUB_TIER_CODES } from "@/content/club";
import { profileSchema } from "@/modules/account/account-schemas";
import {
  availabilityQuerySchema,
  bookingRequestSchema,
  bookingSummarySchema,
} from "@/modules/booking/booking-api";
import { contactSchema } from "@/modules/contact/contact-schema";
import {
  customerEmailSchema,
  verifyCodeBodySchema,
} from "@/modules/customer-auth/customer-auth-api";

/**
 * Contrato de la API /api/v1 para la app móvil (E-021): esquemas Zod de cada petición y respuesta.
 * Los usan las rutas (validación y forma de la respuesta) y el generador del OpenAPI
 * (`npm run docs:api`), así que el contrato publicado no puede separarse del servidor.
 *
 * Reglas de compatibilidad: en v1 solo se AÑADEN campos, operaciones o valores. La app debe ignorar
 * los campos que no conozca y tener un caso por defecto para estados y códigos nuevos.
 */

const isoDateTime = z.iso.datetime({ offset: true });
const localDate = z.string().regex(/^\d{4}-\d{2}-\d{2}$/);
const localTime = z.string().regex(/^\d{2}:\d{2}$/);

// ─── Piezas comunes ──────────────────────────────────────────────────────────────────────────

/** Imagen publicada (URL absoluta). null mientras el salón no la haya entregado. */
export const imageSchema = z
  .object({
    url: z.url(),
    width: z.number().int(),
    height: z.number().int(),
    alt: z.string(),
  })
  .nullable();

export const errorBodySchema = z.object({
  error: z.object({
    code: z.string(),
    message: z.string(),
    details: z.record(z.string(), z.unknown()).optional(),
    requestId: z.string(),
  }),
});

// ─── Público ─────────────────────────────────────────────────────────────────────────────────

export const salonSchema = z.object({
  name: z.string(),
  /** Siempre true: ELVOREA es una demostración. La app debe mostrar `demoNotice`. */
  isDemo: z.boolean(),
  demoNotice: z.string(),
  timezone: z.string(),
  address: z.object({
    street: z.string(),
    postalCode: z.string(),
    city: z.string(),
    region: z.string(),
    country: z.string(),
  }),
  geo: z.object({ latitude: z.number(), longitude: z.number() }),
  contact: z.object({ phone: z.string(), whatsapp: z.string(), email: z.string() }),
  /** Día ISO (1 = lunes … 7 = domingo); sin tramos = cerrado. */
  openingHours: z.array(
    z.object({
      weekday: z.number().int().min(1).max(7),
      ranges: z.array(z.object({ opens: localTime, closes: localTime })),
    }),
  ),
  booking: z.object({
    /** Horas antes de la cita hasta las que el cliente puede anularla desde la app. */
    customerCancellationHours: z.number().int(),
    maxUpcomingAppointments: z.number().int(),
  }),
  legal: z.object({
    /** Versión de la política que acepta quien reserva o escribe (se guarda con el consentimiento). */
    privacyPolicyVersion: z.string(),
    privacyUrl: z.url(),
    cookiesUrl: z.url(),
    legalNoticeUrl: z.url(),
  }),
});

const serviceItemSchema = z.object({
  slug: z.string(),
  name: z.string(),
  description: z.string(),
  durationMinutes: z.number().int(),
  priceCents: z.number().int(),
  /** true = precio orientativo «desde». */
  priceFrom: z.boolean(),
  featured: z.boolean(),
  professionalSlugs: z.array(z.string()),
});

export const catalogSchema = z.object({
  categories: z.array(
    z.object({
      slug: z.string(),
      name: z.string(),
      description: z.string(),
      image: imageSchema,
      services: z.array(serviceItemSchema),
    }),
  ),
});

export const professionalsSchema = z.object({
  professionals: z.array(
    z.object({
      slug: z.string(),
      name: z.string(),
      specialty: z.string(),
      bio: z.string(),
      yearsOfExperience: z.number().int(),
      serviceSlugs: z.array(z.string()),
      image: imageSchema,
    }),
  ),
});

export const gallerySchema = z.object({
  /** Solo las categorías que tienen imágenes. */
  categories: z.array(z.object({ slug: z.string(), label: z.string() })),
  items: z.array(
    z.object({
      id: z.string(),
      category: z.string(),
      caption: z.string(),
      image: imageSchema.unwrap(),
    }),
  ),
});

const benefitSchema = z.object({ id: z.string(), title: z.string(), description: z.string() });

const tierSchema = z.object({
  code: z.enum(CLUB_TIER_CODES),
  name: z.string(),
  description: z.string(),
  minVisits: z.number().int(),
});

export const clubProgramSchema = z.object({
  /** false: el programa está pausado; la app no muestra niveles. */
  active: z.boolean(),
  windowMonths: z.number().int(),
  /** En orden (Essential → VIP). Solo beneficios aprobados por el salón. */
  tiers: z.array(tierSchema.extend({ benefits: z.array(benefitSchema) })),
});

// ─── Acceso ──────────────────────────────────────────────────────────────────────────────────

export const requestCodeSchema = z.object({ email: customerEmailSchema });
export const requestCodeResponseSchema = z.object({
  /** Siempre true si no hay error: el código llega por correo (caduca en 10 minutos). */
  sent: z.boolean(),
  expiresInMinutes: z.number().int(),
});

export const verifyCodeSchema = verifyCodeBodySchema;
export const sessionSchema = z.object({
  /** Guardarlo en almacenamiento seguro y enviarlo como `Authorization: Bearer <token>`. */
  token: z.string(),
  expiresAt: isoDateTime,
  email: z.string(),
});

// ─── Reservas ────────────────────────────────────────────────────────────────────────────────

export const availabilityQuery = availabilityQuerySchema;
export const availabilitySchema = z.object({
  /** Primer y último día reservables. */
  window: z.object({ first: localDate, last: localDate }),
  /** Horas libres (HH:MM, hora del salón) por día consultado. */
  days: z.record(z.string(), z.array(z.string())),
});

/** El correo no viaja: es el de la sesión. La clave de idempotencia va en la cabecera. */
export const createBookingSchema = bookingRequestSchema.omit({ idempotencyKey: true });
export const bookingCreatedSchema = z.object({ booking: bookingSummarySchema });

// ─── Mi cuenta ───────────────────────────────────────────────────────────────────────────────

const appointmentSchema = z.object({
  id: z.uuid(),
  /** Referencia corta que ve el cliente en los correos. */
  reference: z.string(),
  status: z.enum(["PENDING", "CONFIRMED", "CANCELLED", "COMPLETED", "NO_SHOW"]),
  serviceName: z.string(),
  professionalName: z.string(),
  startsAt: isoDateTime,
  /** Fecha y hora en la zona del salón (para mostrar sin convertir). */
  date: localDate,
  time: localTime,
  durationMinutes: z.number().int(),
  priceCents: z.number().int(),
  priceFrom: z.boolean(),
  /** Si todavía se puede anular desde la app (antelación mínima). */
  cancellable: z.boolean(),
});

const tierRefSchema = z.object({ code: z.enum(CLUB_TIER_CODES), name: z.string() });

export const meSchema = z.object({
  email: z.string(),
  /** null: el correo aún no tiene ficha (se crea con la primera reserva). */
  profile: z
    .object({
      firstName: z.string(),
      lastName: z.string(),
      phone: z.string(),
      birthDate: localDate.nullable(),
    })
    .nullable(),
  upcoming: z.array(appointmentSchema),
  /** Visitas completadas, la más reciente primero (máx. 50). */
  history: z.array(appointmentSchema),
  cancellationHours: z.number().int(),
  /** null sin ficha o si el programa no está disponible en este momento. */
  club: z
    .object({
      programActive: z.boolean(),
      member: z.boolean(),
      joinedAt: isoDateTime.nullable(),
      windowMonths: z.number().int(),
      visitsInWindow: z.number().int(),
      tier: tierRefSchema.nullable(),
      next: tierRefSchema
        .extend({
          remainingVisits: z.number().int(),
          /** Tramo recorrido entre el nivel actual y el siguiente (0–1). */
          progress: z.number(),
        })
        .nullable(),
      /** Día hasta el que mantiene el nivel sin visitas nuevas. */
      reviewDate: localDate.nullable(),
      tiers: z.array(tierSchema),
      benefits: z.array(benefitSchema),
      nextTierBenefits: z.array(benefitSchema),
    })
    .nullable(),
});

export const updateProfileSchema = profileSchema.extend({
  /** YYYY-MM-DD, o null / vacío para borrarla. */
  birthDate: z
    .union([z.string(), z.null()])
    .optional()
    .transform((value) => value ?? undefined)
    .pipe(profileSchema.shape.birthDate),
});

export const joinClubSchema = z.object({
  /** Debe ser true: acepta que el salón cuente sus visitas completadas (política de privacidad). */
  acceptTerms: z.literal(true, { error: "Acepta las condiciones del Beauty Club para unirte." }),
});

export const cancelledSchema = z.object({ appointment: appointmentSchema });

// ─── Contacto ────────────────────────────────────────────────────────────────────────────────

export const contactMessageSchema = contactSchema.omit({ website: true });
export const contactReceivedSchema = z.object({ received: z.boolean() });

// ─── Beauty Challenge ────────────────────────────────────────────────────────────────────────

const challengeServiceSchema = serviceItemSchema.pick({
  slug: true,
  name: true,
  durationMinutes: true,
  priceCents: true,
  priceFrom: true,
});

export const challengeSchema = z.object({
  /** Reglas del cálculo, en texto: la app debe mostrarlas (el resultado no es un diagnóstico). */
  rules: z.array(z.string()),
  questions: z.array(
    z.object({
      id: z.string(),
      prompt: z.string(),
      options: z.array(
        z.object({
          id: z.string(),
          label: z.string(),
          /** Foto (puede ser null si el salón aún no la ha entregado) o muestra de colores. */
          visual: z.discriminatedUnion("kind", [
            z.object({ kind: z.literal("image"), image: imageSchema }),
            z.object({ kind: z.literal("swatch"), colors: z.array(z.string()) }),
          ]),
          /** Puntos que suma a cada perfil (slug → puntos): las reglas son públicas. */
          points: z.record(z.string(), z.number().int()),
        }),
      ),
    }),
  ),
  /** En el orden que resuelve los empates. */
  profiles: z.array(
    z.object({
      slug: z.string(),
      name: z.string(),
      summary: z.string(),
      /** Página pública del perfil: la que se comparte (nunca incluye las respuestas). */
      shareUrl: z.url(),
      image: imageSchema,
      services: z.array(challengeServiceSchema),
    }),
  ),
});

export const challengeResultRequestSchema = z.object({
  /** id de pregunta → id de la respuesta elegida. Todas las preguntas, una respuesta cada una. */
  answers: z
    .record(z.string().max(40), z.string().max(40))
    .refine((answers) => Object.keys(answers).length <= 20, "Demasiadas respuestas"),
});

export const challengeResultSchema = z.object({
  profile: z.string(),
  scores: z.array(z.object({ profile: z.string(), points: z.number().int() })),
  /** Respuestas que sumaron puntos al perfil ganador («por qué te ha salido»). */
  reasons: z.array(z.object({ questionId: z.string(), optionId: z.string(), label: z.string() })),
});

// ─── Beauty Advisor ──────────────────────────────────────────────────────────────────────────

/** Presentación del asistente: la app la muestra al abrir el chat. */
export const advisorInfoSchema = z.object({
  name: z.string(),
  welcome: z.string(),
  /** Preguntas de un toque. */
  suggestions: z.array(z.string()),
  /** Aviso de privacidad y límites, siempre visible junto al campo de texto. */
  notice: z.string(),
  /** true si ahora responde con IA; false = modo básico (respuestas predefinidas). */
  aiAvailable: z.boolean(),
  limits: z.object({ maxQuestionChars: z.number().int(), maxHistory: z.number().int() }),
});

/**
 * Historial de la conversación (lo guarda la app, en memoria): el último mensaje es la pregunta.
 * Mismo esquema que el widget de la web.
 */
export const advisorAskSchema = advisorRequestSchema;

export const advisorReplySchema = z.object({
  reply: z.string(),
  /** `ai`: generada con Gemini; `fallback`: respuesta predefinida (modo básico). */
  mode: z.enum(["ai", "fallback"]),
  /** Enlaces calculados por el servidor desde la carta (rutas de la web; la app los traduce a sus pantallas). */
  links: z.array(z.object({ label: z.string(), href: z.string() })),
});
