/**
 * Cálculo del Beauty Challenge: puro y sin dependencias, para usarlo igual en el navegador (el
 * juego de la web), en el servidor (la API de la app) y en las pruebas.
 *
 * Reglas (las mismas que explica la página):
 * 1. Cada respuesta suma sus puntos a uno o dos perfiles.
 * 2. Gana el perfil con más puntos.
 * 3. Empate: gana el que aparece antes en `profileOrder`.
 */

export type ScoringOption = {
  id: string;
  label: string;
  points: Partial<Record<string, number>>;
};

export type ScoringQuestion = { id: string; options: readonly ScoringOption[] };

/** Respuestas: id de pregunta → id de la respuesta elegida. */
export type ChallengeAnswers = Record<string, string>;

export type ChallengeReason = { questionId: string; optionId: string; label: string };

export type ChallengeOutcome =
  | {
      ok: true;
      profile: string;
      /** Puntos de cada perfil, en el orden de `profileOrder`. */
      scores: { profile: string; points: number }[];
      /** Respuestas que sumaron puntos al perfil ganador: el «por qué te ha salido». */
      reasons: ChallengeReason[];
    }
  | { ok: false; error: "incomplete" | "unknown-question" | "unknown-option" };

export function scoreChallenge(
  questions: readonly ScoringQuestion[],
  profileOrder: readonly string[],
  answers: ChallengeAnswers,
): ChallengeOutcome {
  if (Object.keys(answers).some((id) => !questions.some((question) => question.id === id))) {
    return { ok: false, error: "unknown-question" };
  }

  const chosen: { questionId: string; option: ScoringOption }[] = [];
  for (const question of questions) {
    const optionId = answers[question.id];
    if (optionId === undefined) return { ok: false, error: "incomplete" };
    const option = question.options.find((candidate) => candidate.id === optionId);
    if (!option) return { ok: false, error: "unknown-option" };
    chosen.push({ questionId: question.id, option });
  }

  const scores = profileOrder.map((profile) => ({
    profile,
    points: chosen.reduce((sum, { option }) => sum + (option.points[profile] ?? 0), 0),
  }));

  // `reduce` conserva el primero ante un empate: el orden de `profileOrder` decide.
  const winner = scores.reduce((best, current) => (current.points > best.points ? current : best));

  return {
    ok: true,
    profile: winner.profile,
    scores,
    reasons: chosen
      .filter(({ option }) => (option.points[winner.profile] ?? 0) > 0)
      .map(({ questionId, option }) => ({ questionId, optionId: option.id, label: option.label })),
  };
}
