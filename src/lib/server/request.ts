/** Utilidades para peticiones HTTP entrantes, independientes del dominio. */

/**
 * IP del cliente. En Vercel, `x-forwarded-for` la fija la propia plataforma (el cliente no puede
 * falsificarla) y su primer valor es la IP de origen. Fuera de Vercel se usa `x-real-ip`.
 */
export function getClientIp(headers: Headers): string | null {
  const forwarded = headers.get("x-forwarded-for")?.split(",")[0]?.trim();
  const ip = forwarded || headers.get("x-real-ip")?.trim();
  return ip ? ip.slice(0, 64) : null;
}

/**
 * Defensa frente a envíos desde otras webs (CSRF): si el navegador envía `Origin`, debe coincidir
 * con el del sitio. Las peticiones sin `Origin` (herramientas, pruebas) se aceptan: no llevan
 * credenciales que proteger y pasan igualmente el resto de controles.
 */
export function isAllowedOrigin(headers: Headers, siteUrl: string, requestUrl: string): boolean {
  const origin = headers.get("origin");
  if (!origin) return true;
  const allowed = new Set([new URL(siteUrl).origin, new URL(requestUrl).origin]);
  return allowed.has(origin);
}

/** Lee el cuerpo JSON con un límite de tamaño. `undefined` si es demasiado grande o no es JSON. */
export async function readJsonBody(request: Request, maxBytes: number): Promise<unknown> {
  const declared = Number(request.headers.get("content-length") ?? "0");
  if (declared > maxBytes) return undefined;
  const text = await request.text();
  if (new TextEncoder().encode(text).length > maxBytes) return undefined;
  try {
    return JSON.parse(text) as unknown;
  } catch {
    return undefined;
  }
}
