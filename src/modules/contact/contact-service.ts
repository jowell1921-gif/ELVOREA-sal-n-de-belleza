import { PRIVACY_POLICY_VERSION } from "@/content/legal";
import type { ErrorContext } from "@/lib/server/observability";
import type { Mailer } from "@/lib/server/mailer";
import { secondsUntil, type RateLimiter } from "@/lib/server/rate-limit";
import type { CaptchaVerifier } from "@/lib/server/turnstile";

import { contactRequestBodySchema, type ContactResponseStatus } from "./contact-api";
import { buildContactNotificationEmail } from "./contact-email";
import type { ContactRepository, NewContactMessage } from "./contact-repository";

/** Ventana en la que un envío idéntico (mismo correo y mensaje) se considera duplicado. */
export const DUPLICATE_WINDOW_MS = 10 * 60 * 1000;

export interface ContactServiceDeps {
  repository: ContactRepository;
  mailer: Mailer;
  /** Buzón del salón que recibe el aviso. */
  notificationEmail: string;
  /** Turnstile en la web; null en la app nativa (límites más estrictos, D1). */
  captcha: CaptchaVerifier | null;
  /** Límite por origen (huella de la IP). */
  ipRateLimiter: RateLimiter;
  /** Límite por remitente (huella del correo): frena el abuso desde muchas IP. */
  emailRateLimiter: RateLimiter;
  /** Huella irreversible (HMAC) de la IP. */
  hashIp: (ip: string) => string;
  /** Huella del contenido para detectar duplicados. */
  hash: (value: string) => string;
  reportError: (error: unknown, context?: ErrorContext) => void;
  now?: () => Date;
}

export interface ContactServiceResult {
  status: ContactResponseStatus;
  /** Segundos hasta poder reintentar (solo con `rateLimited`). */
  retryAfter?: number;
}

/** Normaliza el texto para comparar envíos: minúsculas y espacios colapsados. */
function normalize(value: string): string {
  return value.toLowerCase().replace(/\s+/g, " ").trim();
}

/**
 * Servicio de mensajes de contacto. Reglas, en este orden:
 * 1. Validar con el mismo esquema que el navegador.
 * 2. Campo trampa relleno → «éxito» sin guardar nada (el bot no sabe que lo han detectado).
 * 3. Límite de envíos por IP y por correo.
 * 4. Verificación anti-bots (Turnstile).
 * 5. Envío idéntico reciente → «éxito» sin duplicar el mensaje.
 * 6. Guardar el mensaje y la prueba del consentimiento.
 * 7. Avisar al salón por correo. Si falla, el mensaje ya está guardado (se ve en el panel): se
 *    registra el error y se responde «éxito», porque la solicitud no se ha perdido.
 *
 * Independiente de HTTP: la ruta solo traduce el resultado a una respuesta.
 */
export function createContactService(deps: ContactServiceDeps) {
  const now = deps.now ?? (() => new Date());

  return {
    async submit({
      body,
      ip,
    }: {
      body: unknown;
      ip: string | null;
    }): Promise<ContactServiceResult> {
      const parsed = contactRequestBodySchema.safeParse(body);
      if (!parsed.success) return { status: "invalid" };
      // `privacy` ya está validado como aceptado por el esquema; se guarda como ConsentRecord.
      const { website, turnstileToken, ...data } = parsed.data;
      if (deps.captcha && !turnstileToken) return { status: "invalid" };

      if (website) return { status: "success" };

      const ipHash = ip ? deps.hashIp(ip) : null;
      const emailKey = deps.hash(normalize(data.email));
      const limits = await Promise.all([
        deps.ipRateLimiter.limit(ipHash ?? "unknown"),
        deps.emailRateLimiter.limit(emailKey),
      ]);
      const blocked = limits.find((limit) => !limit.success);
      if (blocked) {
        return { status: "rateLimited", retryAfter: secondsUntil(blocked.reset, now().getTime()) };
      }

      if (deps.captcha && !(await deps.captcha.verify(turnstileToken ?? "", ip))) {
        return { status: "verificationFailed" };
      }

      const dedupeKey = deps.hash(`${normalize(data.email)}\n${normalize(data.message)}`);
      const since = new Date(now().getTime() - DUPLICATE_WINDOW_MS);
      if (await deps.repository.existsRecentDuplicate(dedupeKey, since)) {
        return { status: "success" };
      }

      const message: NewContactMessage = {
        name: data.name,
        email: data.email.toLowerCase(),
        topic: data.topic,
        message: data.message,
        dedupeKey,
        ...(data.phone ? { phone: data.phone } : {}),
        consent: { policyVersion: PRIVACY_POLICY_VERSION, ipHash },
      };

      let messageId: string;
      try {
        ({ id: messageId } = await deps.repository.create(message));
      } catch (error) {
        deps.reportError(error, { step: "contact.create" });
        return { status: "error" };
      }

      try {
        await deps.mailer.send({
          to: deps.notificationEmail,
          replyTo: message.email,
          ...buildContactNotificationEmail(message, messageId),
        });
        await deps.repository.markNotified(messageId, now());
      } catch (error) {
        deps.reportError(error, { step: "contact.notify", messageId });
      }

      return { status: "success" };
    },
  };
}

export type ContactService = ReturnType<typeof createContactService>;
