import "server-only";

import { headers } from "next/headers";

import { getServerEnv } from "@/lib/server/env";
import { hashIp } from "@/lib/server/hashing";
import type { RateLimitRule } from "@/lib/server/rate-limit";
import { getClientIp } from "@/lib/server/request";
import { getRateLimiter } from "@/lib/server/services";

/**
 * Límites de intentos del panel, además de los propios de Supabase Auth: frenan los ataques de
 * fuerza bruta contra contraseñas y códigos de verificación.
 */
export const ADMIN_RATE_LIMITS = {
  login: { name: "admin:login", requests: 5, windowSeconds: 15 * 60 },
  mfa: { name: "admin:mfa", requests: 5, windowSeconds: 5 * 60 },
} satisfies Record<string, RateLimitRule>;

/**
 * Consume un intento para la IP actual y, si se indica, para una clave extra (el correo o el
 * usuario). Devuelve `false` si se ha superado el límite en cualquiera de las dos.
 */
export async function consumeAdminAttempt(
  rule: keyof typeof ADMIN_RATE_LIMITS,
  extraKey?: string,
): Promise<boolean> {
  const env = getServerEnv();
  const ip = getClientIp(await headers()) ?? "unknown";
  const limiter = getRateLimiter(ADMIN_RATE_LIMITS[rule]);
  const keys = [hashIp(ip, env.IP_HASH_SECRET)];
  if (extraKey) keys.push(hashIp(extraKey, env.IP_HASH_SECRET));
  const results = await Promise.all(keys.map((key) => limiter.limit(key)));
  return results.every((result) => result.success);
}
