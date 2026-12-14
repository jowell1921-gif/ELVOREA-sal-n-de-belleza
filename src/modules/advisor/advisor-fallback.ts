import { routes } from "@/config/routes";
import { advisorHealthReply, advisorWelcome } from "@/content/advisor";

import type { AdvisorLink } from "./advisor-api";
import { isHealthQuestion, normalizeText } from "./advisor-guard";
import { allServices, type AdvisorKnowledge, type KnowledgeService } from "./advisor-knowledge";

/**
 * Modo básico del Beauty Advisor (E-029): respuestas predefinidas con datos reales de la carta, el
 * horario y el club. Se usa cuando no hay clave de Gemini, se agota la cuota gratuita o el servicio
 * falla, para que el asistente siga siendo útil. Reglas fijas y deterministas (sin IA).
 */

export interface FallbackAnswer {
  reply: string;
  links: AdvisorLink[];
}

// Palabras sin valor para buscar servicios.
const STOPWORDS = new Set(
  "a al algo como con cual cuales cuanto cuanta de del el en entre es esta este hay la las lo los me mi para pero por que quiero quisiera se si sin su tiene tienen un una unas unos y yo os vosotros teneis haceis hace hacer precio precios cuesta cuestan vale valen dura duran tarda diferencia recomendais recomiendas servicio servicios".split(
    " ",
  ),
);

// Sinónimos habituales → palabras de la carta.
const SYNONYMS: Record<string, string[]> = {
  mechas: ["balayage", "coloracion"],
  tinte: ["tinte", "raiz"],
  color: ["coloracion", "tinte", "balayage"],
  barba: ["barba"],
  afeitar: ["afeitado"],
  unas: ["manicura", "pedicura"],
  semipermanente: ["manicura", "semipermanente"],
  pies: ["pedicura"],
  cejas: ["cejas"],
  pestanas: ["pestanas"],
  boda: ["evento"],
  bodas: ["evento"],
  fiesta: ["evento"],
  ninos: ["infantil"],
  nino: ["infantil"],
  hidratar: ["hidratacion"],
  danado: ["reconstruccion"],
  quebradizo: ["reconstruccion"],
  piel: ["facial"],
  cara: ["facial"],
  corte: ["corte"],
  cortar: ["corte"],
  pelo: ["corte", "peinado"],
  fino: ["corte"],
};

function tokens(text: string): string[] {
  return normalizeText(text)
    .replace(/[^a-z0-9ñ\s]/g, " ")
    .split(/\s+/)
    .filter((token) => token.length > 2 && !STOPWORDS.has(token));
}

function has(normalized: string, ...words: string[]): boolean {
  return words.some((word) => normalized.includes(word));
}

/** Servicios cuyo nombre o descripción comparten palabras con la pregunta, mejor puntuados primero. */
export function matchServices(question: string, knowledge: AdvisorKnowledge): KnowledgeService[] {
  const asked = tokens(question).flatMap((token) => [token, ...(SYNONYMS[token] ?? [])]);
  if (asked.length === 0) return [];
  const scored = allServices(knowledge).map((service) => {
    const name = tokens(service.name);
    const description = tokens(service.description);
    const category =
      knowledge.categories.find((item) => item.services.includes(service))?.slug ?? "";
    let score = 0;
    for (const word of asked) {
      if (name.some((part) => part.startsWith(word) || word.startsWith(part))) score += 3;
      else if (category.includes(word)) score += 2;
      else if (description.some((part) => part.startsWith(word))) score += 1;
    }
    return { service, score };
  });
  const best = Math.max(...scored.map((item) => item.score));
  if (best < 2) return [];
  return scored
    .filter((item) => item.score >= Math.max(2, best - 1))
    .sort((a, b) => b.score - a.score)
    .slice(0, 3)
    .map((item) => item.service);
}

function serviceLine(service: KnowledgeService): string {
  return `• ${service.name}: ${service.price}, ${service.duration}. ${service.description}`;
}

function bookingLinks(services: KnowledgeService[]): AdvisorLink[] {
  return services.map((service) => ({
    label: `Reservar ${service.name.toLowerCase()}`,
    href: service.bookingHref,
  }));
}

/** Servicios de la carta por su slug (para las respuestas preparadas). */
function pick(knowledge: AdvisorKnowledge, ...slugs: string[]): KnowledgeService[] {
  const services = allServices(knowledge);
  return slugs.flatMap((slug) => services.filter((service) => service.slug === slug));
}

/**
 * Respuestas preparadas para las dudas más habituales (incluidas las sugerencias del widget):
 * orientación general de peluquería, sin datos del salón inventados; los precios y duraciones salen
 * siempre de la carta.
 */
const PREPARED: {
  match: (q: string) => boolean;
  intro: string;
  services: string[];
}[] = [
  {
    match: (q) => has(q, "mechas") && has(q, "balayage"),
    intro:
      "Las mechas clásicas se hacen con papel o gorro desde la raíz: el aclarado es más uniforme y marcado. El balayage se pinta a mano alzada, con un degradado más suave y natural, y la raíz crece de forma más discreta, así que pide menos mantenimiento. En nuestra carta el aclarado se hace con balayage; si solo quieres repasar el color, está el tinte de raíz:",
    services: ["balayage", "tinte-raiz"],
  },
  {
    match: (q) => has(q, "fino", "fina") && has(q, "pelo", "cabello", "corte", "melena"),
    intro:
      "Con el pelo fino suelen funcionar los cortes que dan cuerpo: largos medios o bob, puntas rectas o poco desfiladas y capas suaves solo en la parte superior. Las capas muy marcadas o el pelo muy largo tienden a restar volumen. En la cita te asesoramos según tu cara y tu rutina:",
    services: ["corte-y-peinado", "ritual-hidratacion"],
  },
];

export function answerWithRules(question: string, knowledge: AdvisorKnowledge): FallbackAnswer {
  if (isHealthQuestion(question)) {
    return {
      reply: advisorHealthReply,
      links: [
        {
          label: "Ver tratamientos capilares",
          href: `${routes.services.href}/tratamientos-capilares`,
        },
      ],
    };
  }

  const q = normalizeText(question);

  if (
    has(q, "horario", "abris", "abierto", "cerrais", "cierra", "que hora", "a que hora", "dias abr")
  ) {
    const hours = knowledge.hours.map((entry) => `• ${entry.day}: ${entry.text}`).join("\n");
    return {
      reply: `Este es nuestro horario:\n${hours}\nLa disponibilidad de cada día la ves al reservar.`,
      links: [{ label: "Reservar cita", href: routes.booking.href }],
    };
  }

  if (has(q, "donde", "direccion", "llegar", "ubicaci", "metro", "parking", "aparcar")) {
    const demo = knowledge.isDemo
      ? " Ten en cuenta que ELVOREA es un proyecto de demostración: la dirección es ficticia."
      : "";
    return {
      reply: `Estamos en ${knowledge.address}.${demo}`,
      links: [{ label: "Cómo llegar y contacto", href: routes.contact.href }],
    };
  }

  if (has(q, "club", "nivel", "premium", "vip", "essential", "fideliz", "puntos", "membres")) {
    if (!knowledge.club) {
      return {
        reply: "Te lo cuento todo en la página del Beauty Club.",
        links: [{ label: "Conocer el Beauty Club", href: routes.club.href }],
      };
    }
    const tiers = knowledge.club.tiers
      .map(
        (tier) =>
          `• ${tier.name}, desde ${tier.minVisits} ${tier.minVisits === 1 ? "visita" : "visitas"}: ${tier.description}`,
      )
      .join("\n");
    return {
      reply: `El Beauty Club es gratuito y va por niveles, sin puntos: tu nivel depende de tus visitas completadas en los últimos ${knowledge.club.windowMonths} meses.\n${tiers}\nTe unes desde «Mi cuenta».`,
      links: [{ label: "Conocer el Beauty Club", href: routes.club.href }],
    };
  }

  const prepared = PREPARED.find((entry) => entry.match(q));
  if (prepared) {
    const services = pick(knowledge, ...prepared.services);
    return {
      reply: `${prepared.intro}\n${services.map(serviceLine).join("\n")}`,
      links: bookingLinks(services),
    };
  }

  const services = matchServices(question, knowledge);

  if (services.length > 0) {
    const intro =
      services.length > 1 && has(q, "diferencia", " o ", "mejor", "versus", " vs")
        ? "Te comparo las opciones de la carta:"
        : services.length > 1
          ? "Esto es lo que tenemos en la carta:"
          : "Te cuento:";
    return {
      reply: `${intro}\n${services.map(serviceLine).join("\n")}\nSi dudas, en la cita te asesoramos antes de empezar.`,
      links: bookingLinks(services),
    };
  }

  if (has(q, "reserv", "cita", "disponib", "hueco", "pedir hora")) {
    return {
      reply:
        "Puedes reservar en la web: eliges el servicio, el profesional, el día y la hora entre los huecos libres, y confirmas con un código que te llega al correo.",
      links: [{ label: "Reservar cita", href: routes.booking.href }],
    };
  }

  if (has(q, "telefono", "whatsapp", "correo", "email", "contact", "llamar")) {
    return {
      reply:
        "Todos los datos de contacto y un formulario para escribirnos están en la página de contacto.",
      links: [{ label: "Ir a contacto", href: routes.contact.href }],
    };
  }

  if (
    has(q, "precio", "cuesta", "cuanto", "tarifa", "carta", "servicio", "que haceis", "ofreceis")
  ) {
    const categories = knowledge.categories.map((category) => category.name).join(", ");
    return {
      reply: `Trabajamos ${knowledge.categories.length} áreas: ${categories}. En la carta tienes cada servicio con su precio y su duración. Si me dices qué te interesa, te doy el detalle.`,
      links: [{ label: "Ver la carta completa", href: routes.services.href }],
    };
  }

  if (has(q, "hola", "buenas", "buenos dias", "buenas tardes", "hey")) {
    return { reply: advisorWelcome, links: [] };
  }

  return {
    reply: `En modo básico no tengo una respuesta preparada para eso. Puedo contarte precios y duraciones de los servicios, el horario, cómo reservar o cómo funciona el Beauty Club. Si prefieres hablar con el salón, escríbenos desde contacto.`,
    links: [
      { label: "Ver la carta completa", href: routes.services.href },
      { label: "Ir a contacto", href: routes.contact.href },
    ],
  };
}
