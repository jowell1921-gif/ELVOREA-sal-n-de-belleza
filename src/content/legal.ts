/**
 * Datos del titular de la web (LSSI-CE art. 10 y RGPD art. 13). Fuente ÚNICA: los textos legales
 * los leen de aquí. Un valor null se muestra como «[Pendiente: …]» resaltado y, mientras falte
 * alguno, las páginas legales no se indexan.
 *
 * ELVOREA es una demo: el titular real de esta web es quien la publica (Lowbit Kode). Son los
 * mismos datos que el aviso legal de lowbitkode.com, facilitados por el propietario (2026-12-18).
 * En la web publicada se leen de «Configuración» del panel; esto es el respaldo y el valor inicial.
 */
export type LegalEntity = {
  /** Nombre y apellidos (persona física) o razón social. */
  holderName: string | null;
  /** NIF / DNI. */
  taxId: string | null;
  /** Domicilio a efectos de notificaciones. */
  postalAddress: string | null;
  /** Correo para consultas legales y ejercicio de derechos. */
  contactEmail: string | null;
};

export const legalEntity: LegalEntity = {
  holderName: "Joel Arturo Osorio Coto",
  taxId: "60550633M",
  postalAddress: "Calle de Albendiego 17, 4.º B, 28029 Madrid",
  contactEmail: "hola@lowbitkode.com",
};

/** Fecha de la última actualización de los textos (se muestra en cada página legal). */
export const LEGAL_UPDATED = "18 de diciembre de 2026";

/**
 * Versión de la política de privacidad. Se guarda con cada consentimiento (prueba del RGPD,
 * art. 7.1): cámbiala siempre que cambie el texto de la política.
 */
export const PRIVACY_POLICY_VERSION = "2026-12-18";

export const PENDING_PATTERN = /\[Pendiente: [^\]]+\]/g;

/** Devuelve el valor o la marca de dato pendiente (que la interfaz resalta). */
export function legalValue(value: string | null, description: string): string {
  return value ?? `[Pendiente: ${description}]`;
}

export function isLegalEntityComplete(entity: LegalEntity = legalEntity): boolean {
  return Object.values(entity).every((value) => value !== null && value.trim() !== "");
}
