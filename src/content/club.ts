import { z } from "zod";

/**
 * Beauty Club: valores DE PARTIDA del programa (E-019). El seed los carga una sola vez; después
 * mandan los que el propietario edite en el panel. Ningún beneficio es un descuento económico y
 * todos empiezan en borrador: la web solo publica los aprobados (D4).
 */

export const CLUB_TIER_CODES = ["ESSENTIAL", "PREMIUM", "VIP"] as const;
export type ClubTierCode = (typeof CLUB_TIER_CODES)[number];

const tierSchema = z.object({
  code: z.enum(CLUB_TIER_CODES),
  name: z.string().min(1),
  /** Texto de presentación (Home y página del club). */
  description: z.string().min(1),
  /** Visitas completadas en la ventana necesarias para el nivel (D1). */
  minVisits: z.number().int().min(0),
});

const benefitSchema = z.object({
  tierCode: z.enum(CLUB_TIER_CODES),
  title: z.string().min(1),
  description: z.string().min(1),
});

/** Ventana móvil en la que se cuentan las visitas (continuidad). */
export const CLUB_DEFAULT_WINDOW_MONTHS = 12;

export const clubTiers = z.array(tierSchema).parse([
  {
    code: "ESSENTIAL",
    name: "Essential",
    description:
      "Desde tu primera visita. Novedades del salón, promociones para miembros y un detalle en tu cumpleaños.",
    minVisits: 1,
  },
  {
    code: "PREMIUM",
    name: "Premium",
    description:
      "Al alcanzar las visitas necesarias. Acceso anticipado a promociones y ventajas en tratamientos seleccionados.",
    minVisits: 4,
  },
  {
    code: "VIP",
    name: "VIP",
    description:
      "Para quien vuelve con constancia. Atención preferente, experiencias exclusivas e invitaciones a eventos del salón.",
    minVisits: 8,
  },
]);

export const clubDraftBenefits = z.array(benefitSchema).parse([
  {
    tierCode: "ESSENTIAL",
    title: "Novedades del salón",
    description: "Te contamos antes que a nadie los nuevos servicios y tratamientos.",
  },
  {
    tierCode: "ESSENTIAL",
    title: "Promociones para miembros",
    description: "Propuestas reservadas a quienes forman parte del club.",
  },
  {
    tierCode: "ESSENTIAL",
    title: "Detalle de cumpleaños",
    description: "Un detalle en tu mes de cumpleaños, si nos has indicado tu fecha de nacimiento.",
  },
  {
    tierCode: "PREMIUM",
    title: "Acceso anticipado a promociones",
    description: "Conoces y reservas las promociones antes de que se publiquen.",
  },
  {
    tierCode: "PREMIUM",
    title: "Ventajas en tratamientos seleccionados",
    description: "Condiciones especiales en los tratamientos que el salón elija cada temporada.",
  },
  {
    tierCode: "PREMIUM",
    title: "Prioridad en determinadas reservas",
    description: "Preferencia en fechas de mucha demanda, según disponibilidad.",
  },
  {
    tierCode: "VIP",
    title: "Atención preferente",
    description: "Te atendemos con prioridad cuando nos escribas o llames.",
  },
  {
    tierCode: "VIP",
    title: "Experiencias exclusivas",
    description: "Sesiones y propuestas especiales solo para el nivel VIP.",
  },
  {
    tierCode: "VIP",
    title: "Invitaciones a eventos del salón",
    description: "Presentaciones, talleres y celebraciones del salón.",
  },
]);
