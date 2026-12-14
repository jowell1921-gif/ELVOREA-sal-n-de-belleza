/**
 * Rutas públicas de la web. `ready: false` = la sección aún no se ha construido: su URL existe y
 * muestra una página «en preparación» (sin indexar) para que ningún enlace quede roto.
 * Al construir una sección en su fase, se crea su carpeta en `src/app/` y se marca `ready: true`.
 */
export type RouteEntry = {
  href: `/${string}`;
  label: string;
  ready: boolean;
  /** Fase del plan en la que se construye (documentación interna; no se muestra). */
  phase: number;
  /** Texto que explica qué habrá en la sección mientras se prepara. */
  summary: string;
};

export const routes = {
  home: {
    href: "/",
    label: "Inicio",
    ready: true,
    phase: 1,
    summary: "La página principal del salón.",
  },
  services: {
    href: "/servicios",
    label: "Servicios",
    ready: true,
    phase: 2,
    summary: "La carta completa de servicios, con duración, precio y profesionales de cada uno.",
  },
  gallery: {
    href: "/galeria",
    label: "Galería",
    ready: true,
    phase: 2,
    summary: "Resultados de cortes, color, uñas y tratamientos, con filtros por categoría.",
  },
  contact: {
    href: "/contacto",
    label: "Contacto",
    ready: true,
    phase: 2,
    summary: "Dirección, horarios, mapa y formulario de contacto.",
  },
  booking: {
    href: "/reservar",
    label: "Reservar cita",
    ready: true,
    phase: 4,
    summary: "Reserva online en siete pasos, con disponibilidad real de cada profesional.",
  },
  club: {
    href: "/beauty-club",
    label: "Beauty Club",
    ready: true,
    phase: 5,
    summary: "El programa de membresía por niveles: Essential, Premium y VIP.",
  },
  challenge: {
    href: "/beauty-challenge",
    label: "Beauty Challenge",
    ready: true,
    phase: 6,
    summary: "Un recorrido visual de preguntas que termina en una recomendación de servicios.",
  },
  privacy: {
    href: "/privacidad",
    label: "Política de privacidad",
    ready: true,
    phase: 2,
    summary: "Cómo se tratan los datos personales en esta web.",
  },
  cookies: {
    href: "/cookies",
    label: "Política de cookies",
    ready: true,
    phase: 2,
    summary: "Qué cookies usa la web y cómo configurarlas.",
  },
  legalNotice: {
    href: "/aviso-legal",
    label: "Aviso legal",
    ready: true,
    phase: 2,
    summary: "Información legal del sitio web.",
  },
} as const satisfies Record<string, RouteEntry>;

export type RouteKey = keyof typeof routes;

/** Navegación principal (cabecera y menú móvil). La reserva va aparte, como botón. */
export const mainNavigation: RouteKey[] = ["home", "services", "gallery", "club", "contact"];

export const legalNavigation: RouteKey[] = ["privacy", "cookies", "legalNotice"];

/** URL de la página de una categoría de servicios. */
export function serviceCategoryHref(categorySlug: string): `/${string}` {
  return `${routes.services.href}/${categorySlug}`;
}

/** Enlace a la reserva con el servicio o el profesional ya elegidos (el asistente salta esos pasos). */
export function bookingHref(preselect: { service?: string; professional?: string } = {}): string {
  const params = new URLSearchParams();
  if (preselect.service) params.set("servicio", preselect.service);
  if (preselect.professional) params.set("profesional", preselect.professional);
  const query = params.toString();
  return query ? `${routes.booking.href}?${query}` : routes.booking.href;
}

/** Página pública de un perfil del Beauty Challenge (la que se comparte). */
export function challengeProfileHref(profileSlug: string): `/${string}` {
  return `${routes.challenge.href}/${profileSlug}`;
}

/** Rutas ya construidas (para el sitemap). */
export function getReadyRoutes(): RouteEntry[] {
  return Object.values(routes).filter((route: RouteEntry) => route.ready);
}

/** Rutas aún no construidas: las genera la página dinámica «en preparación». */
export function getPendingRoutes(): RouteEntry[] {
  return Object.values(routes).filter((route: RouteEntry) => !route.ready);
}

export function findRouteBySegment(segment: string): RouteEntry | undefined {
  return Object.values(routes).find((route: RouteEntry) => route.href === `/${segment}`);
}
