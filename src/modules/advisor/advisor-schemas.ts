import { z } from "zod";

import {
  ADVISOR_MAX_HISTORY,
  ADVISOR_MAX_QUESTION_CHARS,
  ADVISOR_MAX_REPLY_CHARS,
  type AdvisorRequest,
} from "./advisor-api";

/**
 * Validación de las peticiones al Beauty Advisor (E-029). Separada de `advisor-api.ts` para que el
 * widget del navegador no arrastre Zod (E-031). Solo la usan el servidor y las pruebas.
 */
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

// Comprobación en compilación: el esquema produce exactamente el tipo público del contrato.
type Equals<A, B> = [A] extends [B] ? ([B] extends [A] ? true : false) : false;
const schemaMatchesContract: Equals<z.infer<typeof advisorRequestSchema>, AdvisorRequest> = true;
void schemaMatchesContract;
