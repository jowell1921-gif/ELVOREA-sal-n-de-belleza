import * as Sentry from "@sentry/nextjs";

import { sentryBaseOptions } from "@/lib/monitoring/sentry-options";

/**
 * Monitorización de errores del servidor (Node.js y Edge) con Sentry (E-032). Sin SENTRY_DSN no se
 * envía nada.
 */
export function register() {
  if (process.env.NEXT_RUNTIME === "nodejs" || process.env.NEXT_RUNTIME === "edge") {
    Sentry.init(sentryBaseOptions(process.env.SENTRY_DSN));
  }
}

/** Errores no controlados en Server Components, Route Handlers y Server Actions. */
export const onRequestError = Sentry.captureRequestError;
