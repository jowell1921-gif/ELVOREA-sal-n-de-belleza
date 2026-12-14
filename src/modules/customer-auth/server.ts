import "server-only";

import { randomBytes, randomInt } from "node:crypto";

import { getPrisma } from "@/lib/server/db";
import { getServerEnv } from "@/lib/server/env";
import { hashIp, sha256 } from "@/lib/server/hashing";
import { reportError } from "@/lib/server/observability";
import type { RateLimitRule } from "@/lib/server/rate-limit";
import { getMailer, getRateLimiter } from "@/lib/server/services";
import { createTurnstileVerifier } from "@/lib/server/turnstile";

import { LOGIN_CODE_LENGTH } from "./customer-auth-api";
import { createPrismaCustomerAuthRepository } from "./customer-auth-repository";
import { createCustomerAuthService, type CustomerAuthService } from "./customer-auth-service";

/** Límites del acceso de clientes (además de la espera de 60 s entre códigos del mismo correo). */
export const CUSTOMER_AUTH_RATE_LIMITS = {
  codePerIp: { name: "customer-code:ip", requests: 10, windowSeconds: 10 * 60 },
  codePerEmail: { name: "customer-code:email", requests: 5, windowSeconds: 60 * 60 },
  verifyPerIp: { name: "customer-verify:ip", requests: 30, windowSeconds: 10 * 60 },
} satisfies Record<string, RateLimitRule>;

/**
 * Límites de la app nativa (E-021, D1): sin captcha, así que más estrictos y con contadores propios.
 * El código solo llega al dueño del correo; lo que se frena es el envío masivo de correos.
 */
export const CUSTOMER_AUTH_APP_RATE_LIMITS = {
  codePerIp: { name: "app-customer-code:ip", requests: 5, windowSeconds: 10 * 60 },
  codePerEmail: { name: "app-customer-code:email", requests: 3, windowSeconds: 60 * 60 },
  verifyPerIp: { name: "app-customer-verify:ip", requests: 20, windowSeconds: 10 * 60 },
} satisfies Record<string, RateLimitRule>;

const services: Partial<Record<"web" | "app", CustomerAuthService>> = {};

/**
 * Servicio de acceso de clientes. `web`: con Turnstile (rutas de la web, cookie). `app`: sin captcha
 * y con límites más estrictos (API /api/v1, token Bearer). Misma tabla de códigos y sesiones.
 */
export function getCustomerAuthService(channel: "web" | "app" = "web"): CustomerAuthService {
  const cached = services[channel];
  if (cached) return cached;
  const env = getServerEnv();
  const limits = channel === "web" ? CUSTOMER_AUTH_RATE_LIMITS : CUSTOMER_AUTH_APP_RATE_LIMITS;
  const created = createCustomerAuthService({
    repository: createPrismaCustomerAuthRepository(getPrisma()),
    mailer: getMailer(),
    captcha: channel === "web" ? createTurnstileVerifier(env.TURNSTILE_SECRET_KEY) : null,
    codeIpRateLimiter: getRateLimiter(limits.codePerIp),
    codeEmailRateLimiter: getRateLimiter(limits.codePerEmail),
    verifyIpRateLimiter: getRateLimiter(limits.verifyPerIp),
    // Mismo secreto del servidor que las huellas de IP; el prefijo «login-code:» separa los usos.
    hmac: (value) => hashIp(value, env.IP_HASH_SECRET),
    sha256,
    hashIp: (ip) => hashIp(ip, env.IP_HASH_SECRET),
    randomCode: () =>
      String(randomInt(0, 10 ** LOGIN_CODE_LENGTH)).padStart(LOGIN_CODE_LENGTH, "0"),
    randomToken: () => randomBytes(32).toString("base64url"),
    reportError,
  });
  services[channel] = created;
  return created;
}
