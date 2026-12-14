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

/** Límites de la app nativa (sin captcha, E-021 D1): más estrictos y con contadores propios. */
export const CONTACT_APP_RATE_LIMITS = {
  perIp: { name: "app-contact:ip", requests: 3, windowSeconds: 10 * 60 },
  perEmail: { name: "app-contact:email", requests: 2, windowSeconds: 60 * 60 },
} satisfies Record<string, RateLimitRule>;

const services: Partial<Record<"web" | "app", ContactService>> = {};

/**
 * Raíz de composición: conecta la lógica del contacto con las implementaciones reales. `web` usa
 * Turnstile; `app` (API /api/v1) no, con límites más estrictos.
 */
export function getContactService(channel: "web" | "app" = "web"): ContactService {
  const cached = services[channel];
  if (cached) return cached;
  const env = getServerEnv();
  const limits = channel === "web" ? CONTACT_RATE_LIMITS : CONTACT_APP_RATE_LIMITS;
  const created = createContactService({
    repository: createPrismaContactRepository(getPrisma()),
    mailer: getMailer(),
    // Sin buzón configurado (desarrollo), el correo de consola solo registra el asunto.
    notificationEmail: env.SALON_NOTIFICATION_EMAIL ?? "desarrollo@localhost",
    captcha: channel === "web" ? createTurnstileVerifier(env.TURNSTILE_SECRET_KEY) : null,
    ipRateLimiter: getRateLimiter(limits.perIp),
    emailRateLimiter: getRateLimiter(limits.perEmail),
    hashIp: (ip) => hashIp(ip, env.IP_HASH_SECRET),
    hash: sha256,
    reportError,
  });
  services[channel] = created;
  return created;
}
