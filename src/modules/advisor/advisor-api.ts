import { z } from "zod";

/**
 * Contrato del Beauty Advisor, compartido por el widget, la ruta web y la API de la app (E-029).
 * El historial lo guarda el navegador (en memoria) y lo envía en cada petición: el servidor no
 * conserva conversaciones.
 */

/** Máximo de caracteres de un mensaje de la persona. */
export const ADVISOR_MAX_QUESTION_CHARS = 500;
/** Máximo de caracteres de una respuesta del asistente devuelta en el historial. */
export const ADVISOR_MAX_REPLY_CHARS = 2000;
/** Mensajes de historial que se aceptan (los más recientes). */
export const ADVISOR_MAX_HISTORY = 12;
/** Tamaño máximo del cuerpo de la petición web. */
export const ADVISOR_MAX_BODY_BYTES = 32 * 1024;

export const advisorMessageSchema = z.discriminatedUnion("role", [
  z.object({
    role: z.literal("user"),
    text: z.string().trim().min(1).max(ADVISOR_MAX_QUESTION_CHARS),
  }),
  z.object({
    role: z.literal("assistant"),
    text: z.string().trim().min(1).max(ADVISOR_MAX_REPLY_CHARS),
  }),
]);

export const advisorRequestSchema = z.object({
  messages: z
    .array(advisorMessageSchema)
    .min(1)
    .max(ADVISOR_MAX_HISTORY)
    .refine((messages) => messages.at(-1)?.role === "user", {
      message: "El último mensaje debe ser de la persona.",
    }),
});

export type AdvisorMessage = z.infer<typeof advisorMessageSchema>;
export type AdvisorRequest = z.infer<typeof advisorRequestSchema>;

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
