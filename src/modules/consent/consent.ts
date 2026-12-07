import { z } from "zod";

/**
 * Consentimiento de cookies y contenido de terceros (RGPD, LSSI-CE art. 22.2 y guía de cookies de la
 * AEPD). Lógica pura, sin acceso al navegador: se prueba de forma aislada.
 *
 * Categorías:
 * - Técnicas (siempre activas): la propia cookie que guarda esta decisión.
 * - Mapas y contenido externo: el mapa de OpenStreetMap de la página de contacto, que se descarga
 *   de un tercero y le comunica la dirección IP de quien lo ve.
 * Al añadir analítica u otra categoría, se añade aquí y se sube CONSENT_VERSION para volver a pedir
 * el consentimiento.
 */

export const CONSENT_COOKIE = "elvorea_consent";

/** Versión de la política. Si cambia, las decisiones anteriores dejan de valer. */
export const CONSENT_VERSION = 1;

/** Validez del consentimiento: 12 meses (la AEPD recomienda no superar 24). */
export const CONSENT_MAX_AGE_SECONDS = 60 * 60 * 24 * 365;

export const optionalCategories = [
  {
    key: "externalMedia",
    label: "Mapas y contenido externo",
    description:
      "Permite cargar el mapa de OpenStreetMap en la página de contacto. Al cargarlo, OpenStreetMap recibe tu dirección IP.",
  },
] as const;

export type OptionalCategory = (typeof optionalCategories)[number]["key"];

const consentSchema = z.object({
  version: z.literal(CONSENT_VERSION),
  externalMedia: z.boolean(),
  /** Fecha de la decisión (ISO 8601), para poder demostrarla y renovarla. */
  decidedAt: z.iso.datetime(),
});

export type Consent = z.infer<typeof consentSchema>;
export type ConsentChoices = Record<OptionalCategory, boolean>;

export function createConsent(choices: ConsentChoices, now: Date = new Date()): Consent {
  return { version: CONSENT_VERSION, ...choices, decidedAt: now.toISOString() };
}

export const acceptAll = (now?: Date) => createConsent({ externalMedia: true }, now);
export const rejectAll = (now?: Date) => createConsent({ externalMedia: false }, now);

export function serializeConsent(consent: Consent): string {
  return encodeURIComponent(JSON.stringify(consent));
}

/**
 * Lee la decisión guardada en la cadena `document.cookie`. Devuelve null si no hay decisión válida
 * (ausente, manipulada o de una versión anterior): en ese caso se vuelve a preguntar.
 */
export function parseConsent(cookieHeader: string): Consent | null {
  const raw = cookieHeader
    .split(";")
    .map((part) => part.trim())
    .find((part) => part.startsWith(`${CONSENT_COOKIE}=`))
    ?.slice(CONSENT_COOKIE.length + 1);
  if (!raw) return null;
  try {
    const parsed = consentSchema.safeParse(JSON.parse(decodeURIComponent(raw)));
    return parsed.success ? parsed.data : null;
  } catch {
    return null;
  }
}

/** Cadena completa para `document.cookie`. `Secure` solo en HTTPS (en local se usa HTTP). */
export function buildConsentCookie(consent: Consent, secure: boolean): string {
  return [
    `${CONSENT_COOKIE}=${serializeConsent(consent)}`,
    "Path=/",
    `Max-Age=${CONSENT_MAX_AGE_SECONDS}`,
    "SameSite=Lax",
    ...(secure ? ["Secure"] : []),
  ].join("; ");
}
