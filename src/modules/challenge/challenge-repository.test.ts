import { describe, expect, it } from "vitest";

import { CHALLENGE_PROFILE_SLUGS } from "@/content/challenge";

import type { ChallengeAnswers } from "./challenge-engine";
import {
  buildProfileView,
  buildQuestionViews,
  getChallengeProfiles,
  getChallengeQuestions,
  getProfileServices,
  scoreAnswers,
} from "./challenge-repository";

/** Todas las combinaciones posibles de respuestas (son pocas: se recorren enteras). */
function* allAnswerSets(): Generator<ChallengeAnswers> {
  const questions = getChallengeQuestions();
  function* walk(index: number, current: ChallengeAnswers): Generator<ChallengeAnswers> {
    if (index === questions.length) {
      yield current;
      return;
    }
    const question = questions[index]!;
    for (const option of question.options) {
      yield* walk(index + 1, { ...current, [question.id]: option.id });
    }
  }
  yield* walk(0, {});
}

describe("contenido del Beauty Challenge", () => {
  it("tiene seis preguntas y un perfil por cada slug, en orden", () => {
    expect(getChallengeQuestions()).toHaveLength(6);
    expect(getChallengeProfiles().map((profile) => profile.slug)).toEqual([
      ...CHALLENGE_PROFILE_SLUGS,
    ]);
  });

  it("cualquier combinación de respuestas da un resultado y todos los perfiles son alcanzables", () => {
    const reached = new Map<string, number>();
    for (const answers of allAnswerSets()) {
      const outcome = scoreAnswers(answers);
      if (!outcome.ok) throw new Error(`Sin resultado: ${JSON.stringify(answers)}`);
      expect(outcome.reasons.length).toBeGreaterThan(0);
      reached.set(outcome.profile, (reached.get(outcome.profile) ?? 0) + 1);
    }
    for (const slug of CHALLENGE_PROFILE_SLUGS) {
      expect(reached.get(slug), `perfil ${slug}`).toBeGreaterThan(0);
    }
  });

  it("recomienda servicios que existen en la carta, con su enlace de reserva", () => {
    for (const profile of getChallengeProfiles()) {
      expect(getProfileServices(profile)).toHaveLength(profile.serviceSlugs.length);
      const view = buildProfileView(profile);
      for (const service of view.services) {
        expect(service.bookingHref).toBe(`/reservar?servicio=${service.slug}`);
      }
    }
  });

  it("todas las imágenes del juego están entregadas (ningún hueco vacío)", () => {
    for (const question of buildQuestionViews()) {
      for (const option of question.options) {
        if (option.visual.kind === "image") expect(option.visual.image.src).not.toBeNull();
      }
    }
    for (const profile of getChallengeProfiles()) {
      expect(buildProfileView(profile).image.src).not.toBeNull();
    }
  });
});
