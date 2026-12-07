/** Respuestas JSON de la API: nunca se guardan en caché (llevan datos de una persona o un estado). */
export function jsonResponse(
  body: unknown,
  status: number,
  headers: Record<string, string> = {},
): Response {
  return Response.json(body, {
    status,
    headers: { "Cache-Control": "no-store", ...headers },
  });
}

/**
 * Para las peticiones que usan la cookie de sesión: el navegador SIEMPRE envía `Origin` en un POST,
 * así que aquí no se acepta su ausencia (a diferencia de `isAllowedOrigin`). Junto con
 * `SameSite=Lax`, impide que otra web actúe con la sesión del cliente (CSRF).
 */
export function hasSameOrigin(headers: Headers, siteUrl: string, requestUrl: string): boolean {
  const origin = headers.get("origin");
  if (!origin) return false;
  return origin === new URL(siteUrl).origin || origin === new URL(requestUrl).origin;
}

export function isJsonRequest(headers: Headers): boolean {
  return !!headers.get("content-type")?.toLowerCase().startsWith("application/json");
}
