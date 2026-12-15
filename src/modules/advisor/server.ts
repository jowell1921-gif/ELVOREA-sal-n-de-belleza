import "server-only";

import { getServerEnv } from "@/lib/server/env";
import { hashIp } from "@/lib/server/hashing";
import { reportError } from "@/lib/server/observability";
import type { RateLimitRule } from "@/lib/server/rate-limit";
import { getRateLimiter } from "@/lib/server/services";
import { clubRepository } from "@/modules/club/server";
import { getSiteData } from "@/modules/site/server";

import type { PublicClubProgram } from "./advisor-knowledge";
import { createAdvisorService, type AdvisorService } from "./advisor-service";
import { createGeminiClient } from "./gemini-client";

/** Límites de preguntas al Beauty Advisor. */
export const ADVISOR_RATE_LIMITS = {
  web: { name: "advisor:ip", requests: 20, windowSeconds: 10 * 60 },
  /** App nativa (sin cookies ni Turnstile): contador propio y algo más estricto. */
  app: { name: "app-advisor:ip", requests: 15, windowSeconds: 10 * 60 },
} satisfies Record<string, RateLimitRule>;

/** Programa del club tal como se publica (solo ventajas aprobadas); null si no está activo. */
async function loadPublicClub(): Promise<PublicClubProgram | null> {
  const program = await clubRepository().getProgram({ approvedOnly: true });
  if (!program || !program.active) return null;
  return {
    windowMonths: program.windowMonths,
    tiers: program.tiers.map((tier) => ({
      name: tier.name,
      minVisits: tier.minVisits,
      description: tier.description,
      benefits: tier.benefits.map(({ title, description }) => ({ title, description })),
    })),
  };
}

const services: Partial<Record<"web" | "app", AdvisorService>> = {};

/**
 * Raíz de composición del Beauty Advisor. Sin `GEMINI_API_KEY` funciona en modo básico. La web y la
 * app comparten el presupuesto diario de Gemini, pero tienen límites por IP separados.
 */
export function getAdvisorService(channel: "web" | "app" = "web"): AdvisorService {
  const cached = services[channel];
  if (cached) return cached;
  const env = getServerEnv();
  const created = createAdvisorService({
    gemini: env.GEMINI_API_KEY
      ? createGeminiClient({ apiKey: env.GEMINI_API_KEY, model: env.GEMINI_MODEL })
      : null,
    loadClub: loadPublicClub,
    loadSiteData: getSiteData,
    ipRateLimiter: getRateLimiter(ADVISOR_RATE_LIMITS[channel]),
    dailyBudget: getRateLimiter({
      name: "advisor:gemini-daily",
      requests: env.GEMINI_DAILY_LIMIT,
      windowSeconds: 24 * 60 * 60,
    }),
    hashIp: (ip) => hashIp(ip, env.IP_HASH_SECRET),
    reportError,
  });
  services[channel] = created;
  return created;
}
