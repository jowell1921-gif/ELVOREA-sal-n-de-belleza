import type { ErrorContext } from "@/lib/server/observability";
import { secondsUntil, type RateLimiter } from "@/lib/server/rate-limit";

import type { AdvisorReply } from "./advisor-api";
import { advisorRequestSchema } from "./advisor-schemas";
import { answerWithRules } from "./advisor-fallback";
import { isHealthQuestion, redactPersonalData } from "./advisor-guard";
import type { SiteData } from "@/modules/site/site-data";

import { buildKnowledge, type PublicClubProgram } from "./advisor-knowledge";
import { buildSystemInstruction, cleanReply, linksForReply } from "./advisor-prompt";
import type { GeminiClient, GeminiFailure, GeminiTurn } from "./gemini-client";

/** Pausa tras un 429 de Gemini: no se insiste mientras la cuota está agotada. */
export const QUOTA_PAUSE_MS = 60_000;
/** Longitud máxima de una respuesta (unas 250 palabras). */
export const MAX_REPLY_CHARS = 1_500;
const MAX_OUTPUT_TOKENS = 600;

const BLOCKED_REPLY =
  "Prefiero no responder a eso. Puedo ayudarte con los servicios del salón, precios, horarios, el Beauty Club o tu reserva.";

export interface AdvisorServiceDeps {
  /** null sin `GEMINI_API_KEY`: el asistente funciona solo en modo básico. */
  gemini: GeminiClient | null;
  /** Programa del Beauty Club publicado (niveles y ventajas aprobadas); null si no está activo. */
  loadClub: () => Promise<PublicClubProgram | null>;
  /** Carta, equipo y horario vigentes (los del panel); sin ella, el contenido de partida. */
  loadSiteData?: () => Promise<SiteData>;
  /** Límite por origen (huella de la IP). */
  ipRateLimiter: RateLimiter;
  /** Presupuesto diario global de llamadas a Gemini (protege la cuota gratuita). */
  dailyBudget: RateLimiter;
  hashIp: (ip: string) => string;
  reportError: (error: unknown, context?: ErrorContext) => void;
  now?: () => number;
}

export type AdvisorServiceResult =
  | ({ status: "success" } & AdvisorReply)
  | { status: "invalid" }
  | { status: "rateLimited"; retryAfter: number };

/**
 * Beauty Advisor (Fase 7, E-029). Reglas, en este orden:
 * 1. Validar el historial (el último mensaje es de la persona; tamaños acotados).
 * 2. Límite de preguntas por IP.
 * 3. Ocultar datos personales antes de que salgan del servidor.
 * 4. Preguntas de salud → respuesta fija (no diagnostica).
 * 5. Gemini con el contexto real del salón, si hay clave, presupuesto diario y no está en pausa.
 * 6. Si Gemini no está disponible por cualquier motivo → modo básico (reglas fijas), nunca un error.
 *
 * No guarda conversaciones. Independiente de HTTP: las rutas solo traducen el resultado.
 */
export function createAdvisorService(deps: AdvisorServiceDeps) {
  const now = deps.now ?? Date.now;
  let pausedUntil = 0;
  let configErrorReported = false;

  async function loadKnowledge() {
    const data = deps.loadSiteData ? await deps.loadSiteData() : undefined;
    try {
      return buildKnowledge(await deps.loadClub(), data);
    } catch (error) {
      deps.reportError(error, { step: "advisor.club" });
      return buildKnowledge(null, data);
    }
  }

  function onFailure(reason: GeminiFailure) {
    if (reason === "quota") pausedUntil = now() + QUOTA_PAUSE_MS;
    if (reason === "config" && !configErrorReported) {
      configErrorReported = true;
      deps.reportError(new Error("Gemini rechaza la clave o el modelo configurados"), {
        step: "advisor.gemini",
      });
    }
  }

  return {
    /** true si el asistente puede usar IA ahora mismo (para el estado de conexión). */
    get aiAvailable(): boolean {
      return deps.gemini !== null && now() >= pausedUntil;
    },

    async ask({ body, ip }: { body: unknown; ip: string | null }): Promise<AdvisorServiceResult> {
      const parsed = advisorRequestSchema.safeParse(body);
      if (!parsed.success) return { status: "invalid" };

      const limit = await deps.ipRateLimiter.limit(ip ? deps.hashIp(ip) : "unknown");
      if (!limit.success) {
        return { status: "rateLimited", retryAfter: secondsUntil(limit.reset, now()) };
      }

      const messages = parsed.data.messages.map((message) => ({
        ...message,
        text: redactPersonalData(message.text),
      }));
      const question = messages.at(-1)!.text;
      const knowledge = await loadKnowledge();
      const fallback = (): AdvisorServiceResult => ({
        status: "success",
        mode: "fallback",
        ...answerWithRules(question, knowledge),
      });

      if (isHealthQuestion(question)) {
        const answer = answerWithRules(question, knowledge);
        return { status: "success", mode: deps.gemini ? "ai" : "fallback", ...answer };
      }

      if (!deps.gemini || now() < pausedUntil) return fallback();

      const budget = await deps.dailyBudget.limit("global");
      if (!budget.success) return fallback();

      // Gemini espera que la conversación empiece por la persona.
      const firstUser = messages.findIndex((message) => message.role === "user");
      const turns: GeminiTurn[] = messages.slice(firstUser).map((message) => ({
        role: message.role === "user" ? "user" : "model",
        text: message.text,
      }));

      try {
        const result = await deps.gemini.generate({
          systemInstruction: buildSystemInstruction(knowledge),
          turns,
          maxOutputTokens: MAX_OUTPUT_TOKENS,
        });
        if (!result.ok) {
          onFailure(result.reason);
          if (result.reason === "blocked") {
            return { status: "success", mode: "ai", reply: BLOCKED_REPLY, links: [] };
          }
          return fallback();
        }
        const reply = cleanReply(result.text).slice(0, MAX_REPLY_CHARS);
        return { status: "success", mode: "ai", reply, links: linksForReply(reply, knowledge) };
      } catch (error) {
        deps.reportError(error, { step: "advisor.gemini" });
        return fallback();
      }
    },
  };
}

export type AdvisorService = ReturnType<typeof createAdvisorService>;
