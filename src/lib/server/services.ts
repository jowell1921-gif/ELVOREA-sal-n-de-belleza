import "server-only";

import { getServerEnv } from "./env";
import {
  createConsoleMailer,
  createFileOutboxMailer,
  createResendMailer,
  type Mailer,
} from "./mailer";
import { createRateLimiter, type RateLimiter, type RateLimitRule } from "./rate-limit";

/**
 * Implementaciones de los servicios externos compartidos. En producción todos son obligatorios
 * (lo garantiza `getServerEnv`); fuera de ella, los que faltan se sustituyen por versiones locales.
 */

let mailer: Mailer | undefined;

export function getMailer(): Mailer {
  if (mailer) return mailer;
  const env = getServerEnv();
  if (env.RESEND_API_KEY && env.EMAIL_FROM) {
    mailer = createResendMailer({ apiKey: env.RESEND_API_KEY, from: env.EMAIL_FROM });
  } else if (env.EMAIL_OUTBOX_DIR) {
    mailer = createFileOutboxMailer(env.EMAIL_OUTBOX_DIR);
  } else {
    mailer = createConsoleMailer();
  }
  return mailer;
}

const limiters = new Map<string, RateLimiter>();

/** Un limitador por regla (se reutiliza entre peticiones de la misma instancia). */
export function getRateLimiter(rule: RateLimitRule): RateLimiter {
  const existing = limiters.get(rule.name);
  if (existing) return existing;
  const env = getServerEnv();
  const credentials =
    env.UPSTASH_REDIS_REST_URL && env.UPSTASH_REDIS_REST_TOKEN
      ? { url: env.UPSTASH_REDIS_REST_URL, token: env.UPSTASH_REDIS_REST_TOKEN }
      : null;
  const limiter = createRateLimiter(rule, credentials);
  limiters.set(rule.name, limiter);
  return limiter;
}
