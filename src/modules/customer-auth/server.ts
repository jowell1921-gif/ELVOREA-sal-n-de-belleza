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

let service: CustomerAuthService | undefined;

export function getCustomerAuthService(): CustomerAuthService {
  if (service) return service;
  const env = getServerEnv();
  service = createCustomerAuthService({
    repository: createPrismaCustomerAuthRepository(getPrisma()),
    mailer: getMailer(),
    captcha: createTurnstileVerifier(env.TURNSTILE_SECRET_KEY),
    codeIpRateLimiter: getRateLimiter(CUSTOMER_AUTH_RATE_LIMITS.codePerIp),
    codeEmailRateLimiter: getRateLimiter(CUSTOMER_AUTH_RATE_LIMITS.codePerEmail),
    verifyIpRateLimiter: getRateLimiter(CUSTOMER_AUTH_RATE_LIMITS.verifyPerIp),
    // Mismo secreto del servidor que las huellas de IP; el prefijo «login-code:» separa los usos.
    hmac: (value) => hashIp(value, env.IP_HASH_SECRET),
    sha256,
    hashIp: (ip) => hashIp(ip, env.IP_HASH_SECRET),
    randomCode: () =>
      String(randomInt(0, 10 ** LOGIN_CODE_LENGTH)).padStart(LOGIN_CODE_LENGTH, "0"),
    randomToken: () => randomBytes(32).toString("base64url"),
    reportError,
  });
  return service;
}
