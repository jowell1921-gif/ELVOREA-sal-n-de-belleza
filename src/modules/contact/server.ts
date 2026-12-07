import "server-only";

import { getPrisma } from "@/lib/server/db";
import { getServerEnv } from "@/lib/server/env";
import { hashIp, sha256 } from "@/lib/server/hashing";
import { reportError } from "@/lib/server/observability";
import type { RateLimitRule } from "@/lib/server/rate-limit";
import { getMailer, getRateLimiter } from "@/lib/server/services";
import { createTurnstileVerifier } from "@/lib/server/turnstile";

import { createPrismaContactRepository } from "./contact-repository";
import { createContactService, type ContactService } from "./contact-service";

/** Límites de envío del formulario de contacto. */
export const CONTACT_RATE_LIMITS = {
  perIp: { name: "contact:ip", requests: 5, windowSeconds: 10 * 60 },
  perEmail: { name: "contact:email", requests: 3, windowSeconds: 60 * 60 },
} satisfies Record<string, RateLimitRule>;

let service: ContactService | undefined;

/** Raíz de composición: conecta la lógica del contacto con las implementaciones reales. */
export function getContactService(): ContactService {
  if (service) return service;
  const env = getServerEnv();
  service = createContactService({
    repository: createPrismaContactRepository(getPrisma()),
    mailer: getMailer(),
    // Sin buzón configurado (desarrollo), el correo de consola solo registra el asunto.
    notificationEmail: env.SALON_NOTIFICATION_EMAIL ?? "desarrollo@localhost",
    captcha: createTurnstileVerifier(env.TURNSTILE_SECRET_KEY),
    ipRateLimiter: getRateLimiter(CONTACT_RATE_LIMITS.perIp),
    emailRateLimiter: getRateLimiter(CONTACT_RATE_LIMITS.perEmail),
    hashIp: (ip) => hashIp(ip, env.IP_HASH_SECRET),
    hash: sha256,
    reportError,
  });
  return service;
}
