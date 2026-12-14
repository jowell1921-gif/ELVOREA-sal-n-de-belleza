import { z } from "zod";

import { services } from "./catalog";
import { imageRegistry } from "./images";

/**
 * Beauty Challenge (Fase 6): preguntas, respuestas, perfiles y reglas de puntuación.
 *
 * Reglas transparentes (se explican en la propia página):
 * - Cada respuesta suma puntos a uno o dos perfiles (`points`).
 * - Gana el perfil con más puntos. En caso de empate, el que aparece antes en `challengeProfiles`.
 * - No hay ningún cálculo oculto ni se guarda ninguna respuesta: es un juego, no un diagnóstico.
 *
 * Cada respuesta y cada perfil tienen su propio hueco en el registro de imágenes (`challenge.*`),
 * así el propietario puede cambiar una imagen sin tocar este archivo.
 */

export const CHALLENGE_PROFILE_SLUGS = [
  "natural-luminoso",
  "cuidado-bienestar",
  "clasico-impecable",
  "atrevido-creativo",
  "practico",
] as const;

/** Reglas del cálculo tal como se explican en la web y en la app. */
export const challengeRules = [
  "Cada respuesta suma puntos a uno o dos estilos.",
  "Al terminar, gana el estilo con más puntos.",
  "Si hay empate, gana el que aparece antes en la lista de estilos.",
  "Es un juego con reglas fijas, no un test de personalidad, un diagnóstico ni un consejo profesional.",
] as const;

export type ChallengeProfileSlug = (typeof CHALLENGE_PROFILE_SLUGS)[number];

const slug = z.string().regex(/^[a-z0-9]+(?:-[a-z0-9]+)*$/);
const imageKey = z
  .string()
  .refine((key) => Object.hasOwn(imageRegistry, key), "Imagen no registrada");
const hexColor = z.string().regex(/^#[0-9a-f]{6}$/i);

/** Visual de una respuesta: una foto del registro o una muestra de colores (elemento de diseño). */
const visualSchema = z.discriminatedUnion("kind", [
  z.object({ kind: z.literal("image"), imageKey }),
  z.object({ kind: z.literal("swatch"), colors: z.array(hexColor).min(1).max(4) }),
]);

const optionSchema = z.object({
  id: slug,
  label: z.string().min(1),
  visual: visualSchema,
  points: z
    .partialRecord(z.enum(CHALLENGE_PROFILE_SLUGS), z.number().int().min(1).max(3))
    .refine((points) => Object.keys(points).length >= 1, "Cada respuesta suma a algún perfil"),
});

const questionSchema = z.object({
  id: slug,
  prompt: z.string().min(1),
  options: z
    .array(optionSchema)
    .min(3)
    .max(4)
    .refine(
      (options) => new Set(options.map((option) => option.id)).size === options.length,
      "Respuestas repetidas",
    ),
});

const profileSchema = z.object({
  slug: z.enum(CHALLENGE_PROFILE_SLUGS),
  name: z.string().min(1),
  summary: z.string().min(1),
  imageKey,
  serviceSlugs: z
    .array(z.string())
    .min(2)
    .max(3)
    .refine(
      (slugs) => slugs.every((serviceSlug) => services.some((s) => s.slug === serviceSlug)),
      "Servicio recomendado inexistente en la carta",
    ),
});

export type ChallengeQuestion = z.infer<typeof questionSchema>;
export type ChallengeOption = z.infer<typeof optionSchema>;
export type ChallengeVisual = z.infer<typeof visualSchema>;
export type ChallengeProfile = z.infer<typeof profileSchema>;

export const challengeQuestions = z
  .array(questionSchema)
  .refine(
    (questions) => new Set(questions.map((question) => question.id)).size === questions.length,
    "Preguntas repetidas",
  )
  .parse([
    {
      id: "estilo",
      prompt: "¿Qué look se parece más a ti?",
      options: [
        {
          id: "natural",
          label: "Natural, con movimiento",
          visual: { kind: "image", imageKey: "challenge.estilo-natural" },
          points: { "natural-luminoso": 2 },
        },
        {
          id: "pulido",
          label: "Pulido y bien definido",
          visual: { kind: "image", imageKey: "challenge.estilo-pulido" },
          points: { "clasico-impecable": 2 },
        },
        {
          id: "color",
          label: "Con color y personalidad",
          visual: { kind: "image", imageKey: "challenge.estilo-color" },
          points: { "atrevido-creativo": 2 },
        },
        {
          id: "facil",
          label: "Fácil de llevar cada día",
          visual: { kind: "image", imageKey: "challenge.estilo-facil" },
          points: { practico: 2 },
        },
      ],
    },
    {
      id: "cambio",
      prompt: "Para tu próxima visita, ¿clásico o atrevido?",
      options: [
        {
          id: "siempre",
          label: "Lo de siempre, pero impecable",
          visual: { kind: "image", imageKey: "challenge.cambio-siempre" },
          points: { "clasico-impecable": 2, practico: 1 },
        },
        {
          id: "nota",
          label: "Un cambio que se note",
          visual: { kind: "image", imageKey: "challenge.cambio-nota" },
          points: { "atrevido-creativo": 2 },
        },
        {
          id: "respiro",
          label: "Un rato para desconectar",
          visual: { kind: "image", imageKey: "challenge.cambio-respiro" },
          points: { "cuidado-bienestar": 2, "natural-luminoso": 1 },
        },
      ],
    },
    {
      id: "cabello",
      prompt: "¿Qué te gustaría conseguir en tu pelo?",
      options: [
        {
          id: "brillo",
          label: "Más brillo y fuerza",
          visual: { kind: "image", imageKey: "challenge.cabello-brillo" },
          points: { "cuidado-bienestar": 2, "natural-luminoso": 1 },
        },
        {
          id: "recogido",
          label: "Un peinado para una ocasión",
          visual: { kind: "image", imageKey: "challenge.cabello-recogido" },
          points: { "natural-luminoso": 2, "atrevido-creativo": 1 },
        },
        {
          id: "trenzas",
          label: "Un estilo diferente",
          visual: { kind: "image", imageKey: "challenge.cabello-trenzas" },
          points: { "atrevido-creativo": 2 },
        },
        {
          id: "corte",
          label: "Un corte que aguante semanas",
          visual: { kind: "image", imageKey: "challenge.cabello-corte" },
          points: { practico: 2, "clasico-impecable": 1 },
        },
      ],
    },
    {
      id: "colores",
      prompt: "¿Con qué colores te quedas?",
      options: [
        {
          id: "tierra",
          label: "Tierra y miel",
          visual: { kind: "swatch", colors: ["#8a6a45", "#c79c68", "#ead2ae"] },
          points: { "natural-luminoso": 2 },
        },
        {
          id: "neutros",
          label: "Blanco, negro y gris",
          visual: { kind: "swatch", colors: ["#191817", "#8a8580", "#f4f3f0"] },
          points: { "clasico-impecable": 2 },
        },
        {
          id: "vivos",
          label: "Cobre, fucsia y tonos vivos",
          visual: { kind: "swatch", colors: ["#b4532a", "#b8326a", "#e0a03a"] },
          points: { "atrevido-creativo": 2 },
        },
        {
          id: "pastel",
          label: "Pasteles suaves",
          visual: { kind: "swatch", colors: ["#e6cfc8", "#d5e0d3", "#f3ece2"] },
          points: { "cuidado-bienestar": 2 },
        },
      ],
    },
    {
      id: "manicura",
      prompt: "¿Qué manicura elegirías?",
      options: [
        {
          id: "sin-esmalte",
          label: "Uñas cuidadas, sin esmalte",
          visual: { kind: "swatch", colors: ["#ecd3c5"] },
          points: { practico: 2, "natural-luminoso": 1 },
        },
        {
          id: "nude",
          label: "Nude o francesa",
          visual: { kind: "swatch", colors: ["#e3c3a8", "#fbf8f3"] },
          points: { "clasico-impecable": 2, "natural-luminoso": 1 },
        },
        {
          id: "intensa",
          label: "Rojo intenso o con diseño",
          visual: { kind: "swatch", colors: ["#7f1822", "#191817"] },
          points: { "atrevido-creativo": 2 },
        },
        {
          id: "manos-pies",
          label: "Manos y pies, con masaje",
          visual: { kind: "swatch", colors: ["#f1e2da", "#d9c1b3"] },
          points: { "cuidado-bienestar": 2 },
        },
      ],
    },
    {
      id: "tiempo",
      prompt: "¿Cuánto tiempo te apetece dedicarte?",
      options: [
        {
          id: "rapido",
          label: "Lo justo, menos de una hora",
          visual: { kind: "image", imageKey: "challenge.tiempo-rapido" },
          points: { practico: 2, "clasico-impecable": 1 },
        },
        {
          id: "hora",
          label: "Una hora tranquila",
          visual: { kind: "image", imageKey: "challenge.tiempo-hora" },
          points: { "natural-luminoso": 1, "clasico-impecable": 1 },
        },
        {
          id: "tarde",
          label: "Una tarde sin prisas",
          visual: { kind: "image", imageKey: "challenge.tiempo-tarde" },
          points: { "cuidado-bienestar": 2, "atrevido-creativo": 1 },
        },
      ],
    },
  ]);

/** En este orden se resuelven los empates. */
export const challengeProfiles = z
  .array(profileSchema)
  .refine(
    (profiles) =>
      profiles.length === CHALLENGE_PROFILE_SLUGS.length &&
      profiles.every((profile, index) => profile.slug === CHALLENGE_PROFILE_SLUGS[index]),
    "Un perfil por slug y en el orden de CHALLENGE_PROFILE_SLUGS",
  )
  .parse([
    {
      slug: "natural-luminoso",
      name: "Natural luminoso",
      summary:
        "Te van los acabados naturales: pelo con brillo y movimiento, piel cuidada y nada que parezca recién salido de la peluquería.",
      imageKey: "challenge.perfil-natural-luminoso",
      serviceSlugs: ["corte-y-peinado", "ritual-hidratacion", "limpieza-facial"],
    },
    {
      slug: "cuidado-bienestar",
      name: "Cuidado y bienestar",
      summary:
        "Tu visita al salón es un rato para ti: tratamientos que devuelven la fuerza al pelo, calma a la piel y descanso a los pies.",
      imageKey: "challenge.perfil-cuidado-bienestar",
      serviceSlugs: ["reconstruccion-capilar", "limpieza-facial", "pedicura-completa"],
    },
    {
      slug: "clasico-impecable",
      name: "Clásico impecable",
      summary:
        "Prefieres lo bien hecho y fácil de mantener: líneas definidas, acabados pulidos y un mantenimiento regular.",
      imageKey: "challenge.perfil-clasico-impecable",
      serviceSlugs: ["corte-masculino", "arreglo-de-barba", "manicura-semipermanente"],
    },
    {
      slug: "atrevido-creativo",
      name: "Atrevido creativo",
      summary:
        "Te apetece que el cambio se note: color con luz, un maquillaje con intención y detalles que marcan la diferencia.",
      imageKey: "challenge.perfil-atrevido-creativo",
      serviceSlugs: ["balayage", "maquillaje-de-evento", "diseno-de-cejas"],
    },
    {
      slug: "practico",
      name: "Práctico sin complicaciones",
      summary:
        "Quieres verte bien sin dedicarle horas: servicios rápidos que duran y se mantienen casi solos.",
      imageKey: "challenge.perfil-practico",
      serviceSlugs: ["corte-masculino", "tinte-raiz", "lifting-de-pestanas"],
    },
  ]);
