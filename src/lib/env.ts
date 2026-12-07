import { z } from "zod";

/**
 * Variables de entorno públicas (llegan al navegador), validadas al arrancar. Las secretas viven en
 * `src/lib/server/env.ts` (`server-only`) y nunca llegan al navegador.
 */
const publicEnvSchema = z.object({
  NEXT_PUBLIC_SITE_URL: z.url().default("http://localhost:3000"),
  /**
   * Indexación en buscadores (E-008). Por defecto desactivada: un salón ficticio no debe aparecer
   * en Google con datos inventados. Solo "true" la activa.
   */
  NEXT_PUBLIC_ALLOW_INDEXING: z
    .enum(["true", "false"])
    .default("false")
    .transform((value) => value === "true"),
  /**
   * Clave PÚBLICA de Cloudflare Turnstile. Por defecto, la clave de prueba oficial (siempre aprueba):
   * en producción el servidor rechaza la clave secreta de prueba, así que un olvido falla de forma
   * segura (ningún envío se acepta sin verificación real).
   */
  NEXT_PUBLIC_TURNSTILE_SITE_KEY: z.string().min(1).default("1x00000000000000000000AA"),
});

export const publicEnv = publicEnvSchema.parse({
  NEXT_PUBLIC_SITE_URL: process.env.NEXT_PUBLIC_SITE_URL || undefined,
  NEXT_PUBLIC_ALLOW_INDEXING: process.env.NEXT_PUBLIC_ALLOW_INDEXING || undefined,
  NEXT_PUBLIC_TURNSTILE_SITE_KEY: process.env.NEXT_PUBLIC_TURNSTILE_SITE_KEY || undefined,
});

export const siteUrl = new URL(publicEnv.NEXT_PUBLIC_SITE_URL);

export const allowIndexing = publicEnv.NEXT_PUBLIC_ALLOW_INDEXING;

export const turnstileSiteKey = publicEnv.NEXT_PUBLIC_TURNSTILE_SITE_KEY;
