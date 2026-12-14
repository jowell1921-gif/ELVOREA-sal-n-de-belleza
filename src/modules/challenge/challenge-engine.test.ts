import { describe, expect, it } from "vitest";

import { scoreChallenge, type ScoringQuestion } from "./challenge-engine";

const questions: ScoringQuestion[] = [
  {
    id: "q1",
    options: [
      { id: "a", label: "A", points: { uno: 2 } },
      { id: "b", label: "B", points: { dos: 2 } },
    ],
  },
  {
    id: "q2",
    options: [
      { id: "a", label: "A2", points: { uno: 1, dos: 1 } },
      { id: "b", label: "B2", points: { dos: 2 } },
    ],
  },
];
const order = ["uno", "dos"];

describe("scoreChallenge", () => {
  it("suma los puntos de cada respuesta y gana el perfil con más", () => {
    const outcome = scoreChallenge(questions, order, { q1: "b", q2: "b" });
    expect(outcome).toEqual({
      ok: true,
      profile: "dos",
      scores: [
        { profile: "uno", points: 0 },
        { profile: "dos", points: 4 },
      ],
      reasons: [
        { questionId: "q1", optionId: "b", label: "B" },
        { questionId: "q2", optionId: "b", label: "B2" },
      ],
    });
  });

  it("en un empate gana el primero del orden de perfiles", () => {
    // Una sola respuesta que suma lo mismo a los dos: decide el orden.
    const tie: ScoringQuestion[] = [
      { id: "q1", options: [{ id: "a", label: "A", points: { uno: 1, dos: 1 } }] },
    ];
    expect(scoreChallenge(tie, ["uno", "dos"], { q1: "a" })).toMatchObject({ profile: "uno" });
    expect(scoreChallenge(tie, ["dos", "uno"], { q1: "a" })).toMatchObject({ profile: "dos" });
  });

  it("explica el resultado solo con las respuestas que sumaron al ganador", () => {
    const outcome = scoreChallenge(questions, order, { q1: "a", q2: "b" });
    // uno 2, dos 2 → empate, gana «uno»; solo q1 le sumó.
    expect(outcome).toMatchObject({
      profile: "uno",
      reasons: [{ questionId: "q1", optionId: "a", label: "A" }],
    });
  });

  it("rechaza respuestas incompletas, preguntas o respuestas que no existen", () => {
    expect(scoreChallenge(questions, order, { q1: "a" })).toEqual({
      ok: false,
      error: "incomplete",
    });
    expect(scoreChallenge(questions, order, { q1: "a", q2: "a", q3: "a" })).toEqual({
      ok: false,
      error: "unknown-question",
    });
    expect(scoreChallenge(questions, order, { q1: "a", q2: "z" })).toEqual({
      ok: false,
      error: "unknown-option",
    });
  });
});
