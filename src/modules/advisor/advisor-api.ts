/**
 * Contrato del Beauty Advisor, compartido por el widget, la ruta web y la API de la app (E-029).
 * El historial lo guarda el navegador (en memoria) y lo envía en cada petición: el servidor no
 * conserva conversaciones.
 *
 * Este archivo no importa Zod (E-031): el widget lo usa en todas las páginas y Zod pesa unos
 * 110 KB. La validación vive en `advisor-schemas.ts`, que solo usa el servidor.
 */

/** Máximo de caracteres de un mensaje de la persona. */
export const ADVISOR_MAX_QUESTION_CHARS = 500;
/** Máximo de caracteres de una respuesta del asistente devuelta en el historial. */
export const ADVISOR_MAX_REPLY_CHARS = 2000;
/** Mensajes de historial que se aceptan (los más recientes). */
export const ADVISOR_MAX_HISTORY = 12;
/** Tamaño máximo del cuerpo de la petición web. */
export const ADVISOR_MAX_BODY_BYTES = 32 * 1024;

/** Mensaje del historial. Los esquemas Zod que lo validan están en `advisor-schemas.ts`. */
export interface AdvisorMessage {
  role: "user" | "assistant";
  text: string;
}

export interface AdvisorRequest {
  messages: AdvisorMessage[];
}

/** Enlace que acompaña a una respuesta (reservar un servicio, ver la carta…). */
export interface AdvisorLink {
  label: string;
  /** Ruta interna de la web («/reservar?servicio=balayage»). */
  href: string;
}

/**
 * - `ai`: respuesta generada por Gemini con el contexto del salón.
 * - `fallback`: respuesta predefinida (sin clave, sin cuota, Gemini no disponible o tema de salud).
 */
export type AdvisorMode = "ai" | "fallback";

export interface AdvisorReply {
  reply: string;
  mode: AdvisorMode;
  links: AdvisorLink[];
}

/** Estados de la ruta web (`POST /api/advisor`). */
export type AdvisorResponse =
  | ({ status: "success" } & AdvisorReply)
  | { status: "invalid" | "forbidden" | "rateLimited" | "error"; retryAfter?: number };
