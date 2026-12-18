import "server-only";

import { z } from "zod";

/**
 * Variables de entorno secretas del servidor. Nunca llegan al navegador (`server-only`).
 *
 * Se validan de forma perezosa (al primer uso): las páginas estáticas se compilan sin secretos.
 *
 * «Producción» es el despliegue real en Vercel (`VERCEL_ENV=production`, lo fija la plataforma), no
 * `NODE_ENV`: `next start` usa `NODE_ENV=production` también en local y en CI. En producción los
 * servicios externos son obligatorios y se prohíben las claves de prueba; fuera de ella, los que
 * faltan se sustituyen por versiones locales (límite en memoria, correo en la consola).
 */

/** Claves secretas de PRUEBA oficiales de Cloudflare Turnstile: nunca válidas en producción. */
export const TURNSTILE_TEST_SECRETS = [
  "1x0000000000000000000000000000000AA",
  "2x0000000000000000000000000000000AA",
  "3x0000000000000000000000000000000AA",
] as const;

const optional = z.string().trim().min(1).optional();

const serverEnvSchema = z
  .object({
    VERCEL_ENV: z.enum(["production", "preview", "development"]).optional(),
    DATABASE_URL: z.url({ protocol: /^postgres(ql)?$/ }),
    /** Secreto para las huellas HMAC de las IP (consentimiento y límites de peticiones). */
    IP_HASH_SECRET: z.string().min(32, "Debe tener al menos 32 caracteres"),
    TURNSTILE_SECRET_KEY: z.string().min(1),
    RESEND_API_KEY: optional,
    /** Remitente de los correos, p. ej. «ELVOREA <reservas@dominio>» (dominio verificado en Resend). */
    EMAIL_FROM: optional,
    /** Buzón del salón: mensajes de contacto y avisos de citas nuevas. */
    SALON_NOTIFICATION_EMAIL: z.email().optional(),
    /** Solo pruebas E2E: carpeta donde se guardan los correos en lugar de enviarlos. */
    EMAIL_OUTBOX_DIR: optional,
    UPSTASH_REDIS_REST_URL: z.url().optional(),
    UPSTASH_REDIS_REST_TOKEN: optional,
    /** Supabase Auth (panel). Públicas por diseño; se validan aquí para exigirlas en producción. */
    NEXT_PUBLIC_SUPABASE_URL: z.url().optional(),
    NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY: optional,
    /**
     * Beauty Advisor (Fase 7, E-029): clave de Google AI Studio, SOLO del nivel gratuito (sin
     * facturación). Sin ella el asistente responde en modo básico (respuestas predefinidas).
     */
    GEMINI_API_KEY: optional,
    /** Modelo de Gemini con nivel gratuito. */
    GEMINI_MODEL: z.string().trim().min(1).default("gemini-3.5-flash-lite"),
    /** Llamadas diarias a Gemini como máximo (todas las personas juntas): protege la cuota gratuita. */
    GEMINI_DAILY_LIMIT: z.coerce.number().int().min(0).default(200),
    /** Tarea programada diaria (E-034): Vercel la envía como «Authorization: Bearer …». */
    CRON_SECRET: z.string().min(16, "Debe tener al menos 16 caracteres").optional(),
  })
  .superRefine((env, ctx) => {
    if (env.VERCEL_ENV !== "production") return;
    const required = [
      "RESEND_API_KEY",
      "EMAIL_FROM",
      "SALON_NOTIFICATION_EMAIL",
      "UPSTASH_REDIS_REST_URL",
      "UPSTASH_REDIS_REST_TOKEN",
      "NEXT_PUBLIC_SUPABASE_URL",
      "NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY",
    ] as const;
    for (const key of required) {
      if (!env[key])
        ctx.addIssue({ code: "custom", path: [key], message: "Obligatoria en producción" });
    }
    if (env.EMAIL_OUTBOX_DIR) {
      ctx.addIssue({
        code: "custom",
        path: ["EMAIL_OUTBOX_DIR"],
        message: "El buzón de pruebas no se puede usar en producción",
      });
    }
    if ((TURNSTILE_TEST_SECRETS as readonly string[]).includes(env.TURNSTILE_SECRET_KEY)) {
      ctx.addIssue({
        code: "custom",
        path: ["TURNSTILE_SECRET_KEY"],
        message: "La clave de prueba de Turnstile no se puede usar en producción",
      });
    }
  });

export type ServerEnv = z.infer<typeof serverEnvSchema>;

/** Valida un conjunto de variables (exportada para las pruebas). Las vacías cuentan como ausentes. */
export function parseServerEnv(source: Record<string, string | undefined>): ServerEnv {
  // Quita espacios y comillas alrededor: erratas habituales al pegar valores en el panel de Vercel.
  const cleaned = Object.fromEntries(
    Object.entries(source).map(([key, value]) => {
      const trimmed = value
        ?.trim()
        .replace(/^(["'])(.*)\1$/, "$2")
        .trim();
      return [key, trimmed ? trimmed : undefined];
    }),
  );
  const result = serverEnvSchema.safeParse(cleaned);
  if (!result.success) {
    throw new Error(
      `Variables de entorno del servidor no válidas:\n${z.prettifyError(result.error)}`,
    );
  }
  return result.data;
}

let cached: ServerEnv | undefined;

export function getServerEnv(): ServerEnv {
  cached ??= parseServerEnv(process.env);
  return cached;
}
