/**
 * Cookie de la sesión del cliente (E-016). HttpOnly (el JavaScript de la página no la lee),
 * Secure (solo HTTPS; los navegadores la aceptan también en http://localhost), SameSite=Lax (no
 * viaja en peticiones POST desde otras webs) y válida en toda la web.
 * Es una cookie técnica necesaria para el servicio pedido: no requiere consentimiento (LSSI art. 22.2).
 */
export const CUSTOMER_SESSION_COOKIE = "elvorea_session";

export function serializeSessionCookie(token: string, expiresAt: Date): string {
  const maxAge = Math.max(0, Math.floor((expiresAt.getTime() - Date.now()) / 1000));
  return `${CUSTOMER_SESSION_COOKIE}=${token}; Path=/; Max-Age=${maxAge}; HttpOnly; Secure; SameSite=Lax`;
}

export function clearSessionCookie(): string {
  return `${CUSTOMER_SESSION_COOKIE}=; Path=/; Max-Age=0; HttpOnly; Secure; SameSite=Lax`;
}

/** Token de la cookie de sesión en las cabeceras de una petición. */
export function readSessionToken(headers: Headers): string | undefined {
  const cookie = headers.get("cookie");
  if (!cookie) return undefined;
  for (const part of cookie.split(";")) {
    const [name, ...value] = part.trim().split("=");
    if (name === CUSTOMER_SESSION_COOKIE) return value.join("=") || undefined;
  }
  return undefined;
}
