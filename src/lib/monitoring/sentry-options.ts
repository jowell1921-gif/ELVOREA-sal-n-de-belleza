import type { ErrorEvent } from "@sentry/nextjs";

/**
 * Opciones comunes de Sentry (servidor y navegador), con privacidad por defecto (E-032), igual que
 * en Lowbit Kode:
 * - Sin datos personales (`sendDefaultPii: false`) y sin grabación de sesiones.
 * - Se eliminan del evento el cuerpo de la petición, las cookies, las cabeceras y el usuario: los
 *   formularios (reserva, contacto, «Mi cuenta») y el Beauty Advisor llevan datos personales.
 * - Las URL se envían sin parámetros (`?…`), por si alguno lleva datos de la persona.
 * Sin DSN no se envía nada: en desarrollo y en las pruebas Sentry está apagado.
 */
export function stripQuery(url: string): string {
  const cut = url.search(/[?#]/);
  return cut === -1 ? url : url.slice(0, cut);
}

export function scrubEvent(event: ErrorEvent): ErrorEvent {
  if (event.request) {
    delete event.request.data;
    delete event.request.cookies;
    delete event.request.headers;
    delete event.request.query_string;
    if (event.request.url) event.request.url = stripQuery(event.request.url);
  }
  if (event.transaction) event.transaction = stripQuery(event.transaction);
  // Las migas de navegación también contienen URL (from/to/url).
  for (const crumb of event.breadcrumbs ?? []) {
    if (!crumb.data) continue;
    for (const key of ["from", "to", "url"]) {
      const value = crumb.data[key];
      if (typeof value === "string") crumb.data[key] = stripQuery(value);
    }
  }
  delete event.user;
  return event;
}

export function sentryBaseOptions(dsn: string | undefined) {
  return {
    dsn,
    enabled: Boolean(dsn),
    sendDefaultPii: false,
    // Rendimiento: una muestra pequeña basta para detectar problemas sin gastar la cuota gratuita.
    tracesSampleRate: 0.1,
    environment: process.env.NEXT_PUBLIC_VERCEL_ENV ?? process.env.NODE_ENV,
    beforeSend: scrubEvent,
  };
}
