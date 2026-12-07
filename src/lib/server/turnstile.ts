import { z } from "zod";

/** Verificación anti-bots de un token emitido por el widget del navegador. */
export interface CaptchaVerifier {
  verify(token: string, ip: string | null): Promise<boolean>;
}

const VERIFY_URL = "https://challenges.cloudflare.com/turnstile/v0/siteverify";
const TIMEOUT_MS = 5_000;

const siteverifyResponse = z.object({ success: z.boolean() });

/**
 * Verificador de Cloudflare Turnstile (API «siteverify»). Cualquier fallo de red, respuesta
 * inesperada o tiempo agotado cuenta como verificación fallida: ante la duda, no se acepta.
 */
export function createTurnstileVerifier(
  secretKey: string,
  fetchImpl: typeof fetch = fetch,
): CaptchaVerifier {
  return {
    async verify(token, ip) {
      const body = new URLSearchParams({ secret: secretKey, response: token });
      if (ip) body.set("remoteip", ip);
      try {
        const response = await fetchImpl(VERIFY_URL, {
          method: "POST",
          body,
          signal: AbortSignal.timeout(TIMEOUT_MS),
        });
        if (!response.ok) return false;
        const parsed = siteverifyResponse.safeParse(await response.json());
        return parsed.success && parsed.data.success;
      } catch {
        return false;
      }
    },
  };
}
