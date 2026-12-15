/**
 * Monitorización de errores en el navegador (E-032). El DSN de Sentry es público por diseño (solo
 * permite enviar eventos). Sin NEXT_PUBLIC_SENTRY_DSN no se descarga ni se envía nada.
 *
 * El SDK (≈ 33 KB comprimidos) se descarga cuando la página ya está lista (en un momento libre del
 * navegador), no con el primer pintado: así no penaliza el rendimiento logrado en la Fase 9 (E-031).
 * Los errores anteriores a esa carga no se registran; los del servidor sí, siempre.
 */
const dsn = process.env.NEXT_PUBLIC_SENTRY_DSN;

if (dsn) {
  const load = () =>
    void Promise.all([import("@sentry/nextjs"), import("@/lib/monitoring/sentry-options")]).then(
      ([Sentry, { sentryBaseOptions }]) => Sentry.init(sentryBaseOptions(dsn)),
    );
  if ("requestIdleCallback" in window) window.requestIdleCallback(load, { timeout: 4000 });
  else setTimeout(load, 2000);
}
