"use client";

import { useEffect, useRef, useState } from "react";
import { ArrowLeft, RotateCcw } from "lucide-react";
import Link from "next/link";

import { ImageView } from "@/components/media/image-view";
import { buttonVariants } from "@/components/ui/button";
import { challengeProfileHref, routes } from "@/config/routes";
import { cn } from "@/lib/utils";
import { scoreChallenge, type ChallengeAnswers } from "@/modules/challenge/challenge-engine";
import type {
  ChallengeProfileView,
  ChallengeQuestionView,
} from "@/modules/challenge/challenge-view";

import { ChallengeServiceList } from "./challenge-service-list";
import { OptionVisual } from "./option-visual";
import { ShareProfileButton } from "./share-profile-button";

type ChallengeGameProps = {
  questions: ChallengeQuestionView[];
  /** En el orden que resuelve los empates. */
  profiles: ChallengeProfileView[];
};

type Phase = { name: "intro" } | { name: "question"; index: number } | { name: "result" };

/**
 * El recorrido del Beauty Challenge: portada, una pregunta por pantalla y resultado.
 * - Elegir una respuesta pasa a la siguiente; «Atrás» vuelve y conserva lo elegido.
 * - El resultado se calcula aquí con el mismo motor que la API (`scoreChallenge`). Nada se envía
 *   ni se guarda: al recargar, el juego empieza de nuevo.
 * - Cada cambio de pantalla lleva el foco a su titular, para teclado y lectores de pantalla.
 */
export function ChallengeGame({ questions, profiles }: ChallengeGameProps) {
  const [phase, setPhase] = useState<Phase>({ name: "intro" });
  const [answers, setAnswers] = useState<ChallengeAnswers>({});
  const [direction, setDirection] = useState<"forward" | "back">("forward");
  const headingRef = useRef<HTMLHeadingElement>(null);
  const stageRef = useRef<HTMLDivElement>(null);
  const hasMoved = useRef(false);

  useEffect(() => {
    // En la carga inicial el foco no se mueve: solo tras una acción de la persona.
    if (!hasMoved.current) return;
    // La pantalla nueva empieza en su parte superior (progreso incluido), bajo la cabecera fija; el
    // foco va al titular sin provocar otro desplazamiento.
    const stage = stageRef.current;
    if (stage && stage.getBoundingClientRect().top < 96) {
      const smooth = !window.matchMedia("(prefers-reduced-motion: reduce)").matches;
      stage.scrollIntoView({ block: "start", behavior: smooth ? "smooth" : "auto" });
    }
    headingRef.current?.focus({ preventScroll: true });
  }, [phase]);

  function go(next: Phase, towards: "forward" | "back" = "forward") {
    hasMoved.current = true;
    setDirection(towards);
    setPhase(next);
  }

  function choose(questionId: string, optionId: string, index: number) {
    setAnswers((current) => ({ ...current, [questionId]: optionId }));
    go(index + 1 < questions.length ? { name: "question", index: index + 1 } : { name: "result" });
  }

  function restart() {
    setAnswers({});
    go({ name: "question", index: 0 });
  }

  const total = questions.length;

  return (
    <div ref={stageRef} data-direction={direction} className="scroll-mt-28">
      {phase.name === "intro" ? (
        <div key="intro" className="challenge-step grid items-center gap-12 lg:grid-cols-12">
          <div className="grid grid-cols-3 gap-3 sm:gap-5 lg:col-span-6" aria-hidden="true">
            {questions[0]!.options.slice(0, 3).map((option, index) => (
              <OptionVisual
                key={option.id}
                visual={option.visual}
                sizes="(min-width: 1024px) 15vw, 30vw"
                className={cn(index === 1 && "translate-y-8")}
              />
            ))}
          </div>
          <div className="lg:col-span-5 lg:col-start-8">
            <h2 ref={headingRef} tabIndex={-1} className="text-title focus:outline-none">
              Seis preguntas, un estilo
            </h2>
            <p className="text-lede text-ink-soft mt-5">
              Elige la imagen que más te guste en cada pantalla. Tarda unos dos minutos, no hace
              falta registrarse y tus respuestas no se guardan.
            </p>
            <button
              type="button"
              className={cn(buttonVariants(), "mt-9")}
              onClick={() => go({ name: "question", index: 0 })}
            >
              Empezar
            </button>
          </div>
        </div>
      ) : null}

      {phase.name === "question" ? (
        <QuestionScreen
          key={questions[phase.index]!.id}
          question={questions[phase.index]!}
          number={phase.index + 1}
          total={total}
          selected={answers[questions[phase.index]!.id]}
          headingRef={headingRef}
          onChoose={(optionId) => choose(questions[phase.index]!.id, optionId, phase.index)}
          onBack={() =>
            go(
              phase.index === 0 ? { name: "intro" } : { name: "question", index: phase.index - 1 },
              "back",
            )
          }
        />
      ) : null}

      {phase.name === "result" ? (
        <ResultScreen
          questions={questions}
          profiles={profiles}
          answers={answers}
          headingRef={headingRef}
          onRestart={restart}
          onBack={() => go({ name: "question", index: total - 1 }, "back")}
        />
      ) : null}
    </div>
  );
}

type QuestionScreenProps = {
  question: ChallengeQuestionView;
  number: number;
  total: number;
  selected: string | undefined;
  headingRef: React.RefObject<HTMLHeadingElement | null>;
  onChoose: (optionId: string) => void;
  onBack: () => void;
};

function QuestionScreen({
  question,
  number,
  total,
  selected,
  headingRef,
  onChoose,
  onBack,
}: QuestionScreenProps) {
  const four = question.options.length === 4;

  return (
    <div className="challenge-step">
      <div className="flex items-center justify-between gap-4">
        <p className="text-ink-soft text-sm tabular-nums">
          Pregunta {number} de {total}
        </p>
        <button
          type="button"
          onClick={onBack}
          className="text-ink-soft gold-pill text-pill hover:text-ink focus-visible:text-ink inline-flex items-center gap-1.5 text-sm"
        >
          <ArrowLeft aria-hidden="true" className="size-4" />
          Atrás
        </button>
      </div>
      <div
        role="progressbar"
        aria-label="Progreso del Beauty Challenge"
        aria-valuemin={0}
        aria-valuemax={total}
        aria-valuenow={number - 1}
        aria-valuetext={`${number - 1} de ${total} respondidas`}
        className="bg-sand/60 mt-3 h-1 overflow-hidden rounded-full"
      >
        <div
          className="challenge-progress bg-bronze h-full rounded-full"
          style={{ width: `${((number - 1) / total) * 100}%` }}
        />
      </div>

      <h2
        ref={headingRef}
        tabIndex={-1}
        className="text-title mt-10 max-w-3xl focus:outline-none lg:mt-14"
      >
        {question.prompt}
      </h2>

      <ul
        className={cn(
          "mt-10 grid grid-cols-2 gap-x-4 gap-y-8 sm:gap-x-6 lg:mt-12",
          four ? "lg:grid-cols-4" : "sm:grid-cols-3",
        )}
      >
        {question.options.map((option) => {
          const isSelected = selected === option.id;
          return (
            <li key={option.id}>
              <button
                type="button"
                aria-pressed={isSelected}
                onClick={() => onChoose(option.id)}
                className="group w-full text-left"
              >
                <OptionVisual
                  visual={option.visual}
                  sizes={four ? "(min-width: 1024px) 22vw, 46vw" : "(min-width: 640px) 30vw, 46vw"}
                  className={cn(
                    "ring-offset-cream ring-offset-4 transition-shadow duration-300",
                    isSelected
                      ? "ring-bronze ring-2"
                      : "group-hover:ring-champagne group-hover:ring-1",
                  )}
                />
                <span className="mt-4 block text-[1.0625rem] leading-snug">{option.label}</span>
              </button>
            </li>
          );
        })}
      </ul>
    </div>
  );
}

type ResultScreenProps = {
  questions: ChallengeQuestionView[];
  profiles: ChallengeProfileView[];
  answers: ChallengeAnswers;
  headingRef: React.RefObject<HTMLHeadingElement | null>;
  onRestart: () => void;
  onBack: () => void;
};

function ResultScreen({
  questions,
  profiles,
  answers,
  headingRef,
  onRestart,
  onBack,
}: ResultScreenProps) {
  const outcome = scoreChallenge(
    questions,
    profiles.map((profile) => profile.slug),
    answers,
  );
  const profile = outcome.ok ? profiles.find((p) => p.slug === outcome.profile) : undefined;

  // No debería ocurrir (solo se llega aquí respondiendo todo), pero nunca se muestra un resultado
  // inventado: se ofrece volver a empezar.
  if (!outcome.ok || !profile) {
    return (
      <div className="challenge-step">
        <h2 ref={headingRef} tabIndex={-1} className="text-title focus:outline-none">
          Falta alguna respuesta
        </h2>
        <button type="button" className={cn(buttonVariants(), "mt-8")} onClick={onRestart}>
          Volver a empezar
        </button>
      </div>
    );
  }

  return (
    <div className="challenge-step grid gap-12 lg:grid-cols-12 lg:gap-10">
      <ImageView
        image={profile.image}
        sizes="(min-width: 1024px) 36vw, 90vw"
        className="arch mx-auto w-full max-w-md lg:sticky lg:top-28 lg:col-span-5 lg:max-w-none lg:self-start"
      />

      <div className="lg:col-span-6 lg:col-start-7">
        <p className="text-bronze">Tu resultado</p>
        <h2
          ref={headingRef}
          tabIndex={-1}
          className="text-title mt-3 hyphens-auto focus:outline-none"
        >
          {profile.name}
        </h2>
        <p className="text-lede text-ink-soft mt-6">{profile.summary}</p>

        <div className="mt-8">
          <h3 className="font-medium">Por qué te ha salido</h3>
          <p className="text-ink-soft mt-1 text-[0.9375rem]">
            Estas respuestas sumaron puntos a «{profile.name}»:
          </p>
          <ul className="mt-3 flex flex-wrap gap-2">
            {outcome.reasons.map((reason) => (
              <li
                key={reason.questionId}
                className="bg-cream-deep rounded-full px-3.5 py-1.5 text-[0.9375rem]"
              >
                {reason.label}
              </li>
            ))}
          </ul>
        </div>

        <div className="mt-12">
          <h3 className="text-subtitle mb-4">Servicios que te recomendamos</h3>
          <ChallengeServiceList services={profile.services} itemHeading="h4" />
        </div>

        <div className="mt-10 flex flex-wrap items-start gap-4">
          <ShareProfileButton
            path={challengeProfileHref(profile.slug)}
            profileName={profile.name}
            variant="primary"
          />
          <button
            type="button"
            onClick={onRestart}
            className={buttonVariants({ variant: "outline" })}
          >
            <RotateCcw aria-hidden="true" className="size-4" />
            Volver a jugar
          </button>
        </div>
        <p className="text-ink-soft mt-4 text-sm">
          ¿Quieres cambiar la última respuesta?{" "}
          <button
            type="button"
            onClick={onBack}
            className="text-ink gold-pill text-pill hover:text-ink focus-visible:text-ink underline underline-offset-4 hover:no-underline"
          >
            Volver a la pregunta {questions.length}
          </button>
          . Es un juego con reglas fijas, no un diagnóstico ni un consejo profesional. Consulta la{" "}
          <Link href={routes.services.href} className="text-ink underline underline-offset-4">
            carta completa
          </Link>
          .
        </p>
      </div>
    </div>
  );
}
