import { bookingHref } from "@/config/routes";
import {
  CHALLENGE_PROFILE_SLUGS,
  challengeProfiles,
  challengeQuestions,
  type ChallengeProfile,
  type ChallengeProfileSlug,
} from "@/content/challenge";
import type { ImageKey } from "@/content/images";
import type { Service } from "@/content/schemas";
import { formatDuration, formatPrice } from "@/lib/format";
import { resolveImage } from "@/lib/images";
import { getServiceBySlug } from "@/modules/catalog/catalog-repository";
import { contentSiteData, type SiteData } from "@/modules/site/site-data";

import { scoreChallenge, type ChallengeAnswers } from "./challenge-engine";
import type { ChallengeProfileView, ChallengeQuestionView } from "./challenge-view";

/**
 * Acceso al Beauty Challenge. Los componentes y la API nunca importan `src/content/challenge`
 * directamente (mismo patrón que el catálogo).
 */

export function getChallengeQuestions() {
  return challengeQuestions;
}

export function getChallengeProfiles(): ChallengeProfile[] {
  return challengeProfiles;
}

export function isChallengeProfileSlug(value: string): value is ChallengeProfileSlug {
  return (CHALLENGE_PROFILE_SLUGS as readonly string[]).includes(value);
}

export function getChallengeProfile(slug: string): ChallengeProfile | undefined {
  return challengeProfiles.find((profile) => profile.slug === slug);
}

/**
 * Servicios recomendados de un perfil, con los datos vigentes de la carta. Si el salón retira un
 * servicio desde el panel, deja de recomendarse (E-030).
 */
export function getProfileServices(
  profile: ChallengeProfile,
  data: SiteData = contentSiteData(),
): Service[] {
  return profile.serviceSlugs.flatMap((slug) => {
    const service = getServiceBySlug(slug, data);
    return service ? [service] : [];
  });
}

/** Calcula el resultado con las reglas publicadas (lo usa la API; el juego usa el mismo motor). */
export function scoreAnswers(answers: ChallengeAnswers) {
  return scoreChallenge(challengeQuestions, CHALLENGE_PROFILE_SLUGS, answers);
}

export function buildQuestionViews(): ChallengeQuestionView[] {
  return challengeQuestions.map((question) => ({
    id: question.id,
    prompt: question.prompt,
    options: question.options.map((option) => ({
      id: option.id,
      label: option.label,
      points: option.points,
      visual:
        option.visual.kind === "image"
          ? { kind: "image", image: resolveImage(option.visual.imageKey as ImageKey) }
          : { kind: "swatch", colors: option.visual.colors },
    })),
  }));
}

export function buildProfileView(
  profile: ChallengeProfile,
  data: SiteData = contentSiteData(),
): ChallengeProfileView {
  return {
    slug: profile.slug,
    name: profile.name,
    summary: profile.summary,
    image: resolveImage(profile.imageKey as ImageKey),
    services: getProfileServices(profile, data).map((service) => ({
      slug: service.slug,
      name: service.name,
      price: formatPrice(service.priceCents, service.priceFrom),
      duration: formatDuration(service.durationMinutes),
      bookingHref: bookingHref({ service: service.slug }),
    })),
  };
}
