import { Ratelimit } from "@upstash/ratelimit";
import { Redis } from "@upstash/redis";

/** Resultado de consumir una petición del cupo. */
export interface RateLimitResult {
  success: boolean;
  /** Momento (ms desde epoch) en que se renueva el cupo. */
  reset: number;
}

/** Límite de peticiones por clave (huella de IP, de correo…) en una ventana de tiempo. */
export interface RateLimiter {
  limit(key: string): Promise<RateLimitResult>;
}

export interface RateLimitRule {
  /** Prefijo que separa los contadores de cada regla. */
  name: string;
  requests: number;
  windowSeconds: number;
}

export interface UpstashCredentials {
  url: string;
  token: string;
}

/**
 * Implementación con Upstash Redis: compartida entre todas las instancias serverless. Obligatoria
 * en producción (un contador en memoria no sirve con varias instancias).
 */
export function createUpstashRateLimiter(
  rule: RateLimitRule,
  credentials: UpstashCredentials,
): RateLimiter {
  const ratelimit = new Ratelimit({
    redis: new Redis({ url: credentials.url, token: credentials.token }),
    limiter: Ratelimit.slidingWindow(rule.requests, `${rule.windowSeconds} s`),
    prefix: `elvorea:${rule.name}`,
    analytics: false,
  });
  return {
    async limit(key) {
      const { success, reset } = await ratelimit.limit(key);
      return { success, reset };
    },
  };
}

/** Implementación en memoria (ventana fija) para desarrollo y pruebas. Nunca en producción. */
export function createMemoryRateLimiter(
  rule: RateLimitRule,
  now: () => number = Date.now,
): RateLimiter {
  const windows = new Map<string, { count: number; reset: number }>();
  return {
    async limit(key) {
      const current = now();
      const entry = windows.get(key);
      if (!entry || entry.reset <= current) {
        const reset = current + rule.windowSeconds * 1000;
        windows.set(key, { count: 1, reset });
        return { success: true, reset };
      }
      entry.count += 1;
      return { success: entry.count <= rule.requests, reset: entry.reset };
    },
  };
}

/** Elige Upstash si hay credenciales y, si no, la versión en memoria. */
export function createRateLimiter(
  rule: RateLimitRule,
  credentials: UpstashCredentials | null,
): RateLimiter {
  return credentials ? createUpstashRateLimiter(rule, credentials) : createMemoryRateLimiter(rule);
}

/** Segundos hasta poder reintentar (mínimo 1), para la cabecera `Retry-After`. */
export function secondsUntil(reset: number, now: number = Date.now()): number {
  return Math.max(1, Math.ceil((reset - now) / 1000));
}
