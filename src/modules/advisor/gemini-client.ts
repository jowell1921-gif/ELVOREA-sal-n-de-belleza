/**
 * Cliente mínimo de la API de Gemini (Google AI Studio) por REST, sin SDK: una sola llamada
 * (`generateContent`) no justifica una dependencia nueva (E-029). Solo se usa en el servidor: la
 * clave nunca llega al navegador.
 *
 * Documentación: https://ai.google.dev/gemini-api/docs (endpoint v1beta, clave en la cabecera
 * `x-goog-api-key`, instrucciones de sistema en `system_instruction`). No se envían `temperature`
 * ni `top_p`: los modelos Gemini 3.6+ y 4 los ignoran y avisan de que darán error en el futuro.
 */

const GEMINI_ENDPOINT = "https://generativelanguage.googleapis.com/v1beta/models";

export interface GeminiTurn {
  role: "user" | "model";
  text: string;
}

export interface GeminiRequest {
  systemInstruction: string;
  turns: GeminiTurn[];
  maxOutputTokens: number;
}

/**
 * - `quota`: límite del nivel gratuito agotado (429).
 * - `blocked`: Google bloqueó la petición o la respuesta por seguridad.
 * - `unavailable`: error de red, tiempo agotado, 5xx o respuesta vacía.
 * - `config`: clave o modelo no válidos (400/401/403/404): hay que revisar la configuración.
 */
export type GeminiFailure = "quota" | "blocked" | "unavailable" | "config";

export type GeminiResult = { ok: true; text: string } | { ok: false; reason: GeminiFailure };

export interface GeminiClient {
  generate(request: GeminiRequest): Promise<GeminiResult>;
}

interface GeminiResponseBody {
  promptFeedback?: { blockReason?: string };
  candidates?: {
    finishReason?: string;
    content?: { parts?: { text?: string; thought?: boolean }[] };
  }[];
}

export function createGeminiClient(options: {
  apiKey: string;
  model: string;
  timeoutMs?: number;
  fetch?: typeof fetch;
}): GeminiClient {
  const doFetch = options.fetch ?? fetch;
  const timeoutMs = options.timeoutMs ?? 12_000;
  const url = `${GEMINI_ENDPOINT}/${encodeURIComponent(options.model)}:generateContent`;

  return {
    async generate(request) {
      let response: Response;
      try {
        response = await doFetch(url, {
          method: "POST",
          headers: { "Content-Type": "application/json", "x-goog-api-key": options.apiKey },
          body: JSON.stringify({
            system_instruction: { parts: [{ text: request.systemInstruction }] },
            contents: request.turns.map((turn) => ({
              role: turn.role,
              parts: [{ text: turn.text }],
            })),
            generationConfig: { maxOutputTokens: request.maxOutputTokens },
          }),
          signal: AbortSignal.timeout(timeoutMs),
          cache: "no-store",
        });
      } catch {
        return { ok: false, reason: "unavailable" };
      }

      if (response.status === 429) return { ok: false, reason: "quota" };
      if ([400, 401, 403, 404].includes(response.status)) return { ok: false, reason: "config" };
      if (!response.ok) return { ok: false, reason: "unavailable" };

      let body: GeminiResponseBody;
      try {
        body = (await response.json()) as GeminiResponseBody;
      } catch {
        return { ok: false, reason: "unavailable" };
      }
      if (body.promptFeedback?.blockReason) return { ok: false, reason: "blocked" };
      const candidate = body.candidates?.[0];
      if (
        candidate?.finishReason &&
        ["SAFETY", "PROHIBITED_CONTENT", "BLOCKLIST", "SPII"].includes(candidate.finishReason)
      ) {
        return { ok: false, reason: "blocked" };
      }
      // Las partes de «pensamiento» (si el modelo las devuelve) no se muestran.
      const text = (candidate?.content?.parts ?? [])
        .filter((part) => !part.thought && typeof part.text === "string")
        .map((part) => part.text)
        .join("")
        .trim();
      return text ? { ok: true, text } : { ok: false, reason: "unavailable" };
    },
  };
}
