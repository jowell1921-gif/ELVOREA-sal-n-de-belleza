/**
 * Registro centralizado de errores inesperados del servidor. Hoy escribe en la consola (los registros
 * de Vercel); en la Fase 10 se conectará Sentry aquí, sin cambiar a quien llama.
 *
 * El contexto solo admite datos técnicos (paso, identificadores internos): nunca nombres, correos,
 * mensajes ni IP.
 */
export type ErrorContext = Record<string, string | number>;

export function reportError(error: unknown, context: ErrorContext = {}): void {
  const message = error instanceof Error ? `${error.name}: ${error.message}` : String(error);
  console.error("[elvorea]", message, context);
}
