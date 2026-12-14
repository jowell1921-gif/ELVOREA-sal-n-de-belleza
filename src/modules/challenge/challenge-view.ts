import type { ResolvedImage } from "@/lib/images";

import type { ScoringOption } from "./challenge-engine";

/**
 * Datos del Beauty Challenge listos para la interfaz (serializables: el servidor los prepara y el
 * juego, que es un componente de cliente, los recibe como props).
 */

export type ChallengeOptionVisualView =
  { kind: "image"; image: ResolvedImage } | { kind: "swatch"; colors: string[] };

export type ChallengeOptionView = ScoringOption & { visual: ChallengeOptionVisualView };

export type ChallengeQuestionView = { id: string; prompt: string; options: ChallengeOptionView[] };

export type ChallengeServiceView = {
  slug: string;
  name: string;
  price: string;
  duration: string;
  bookingHref: string;
};

export type ChallengeProfileView = {
  slug: string;
  name: string;
  summary: string;
  image: ResolvedImage;
  services: ChallengeServiceView[];
};
