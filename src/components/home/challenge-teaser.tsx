import { OptionVisual } from "@/components/challenge/option-visual";
import { Container } from "@/components/layout/container";
import { SectionHeading } from "@/components/layout/section-heading";
import { ButtonLink } from "@/components/ui/button";
import { routes } from "@/config/routes";
import { buildQuestionViews } from "@/modules/challenge/challenge-repository";

/**
 * Invitación al Beauty Challenge (D5). Los espejos en arco son las respuestas reales de la primera
 * pregunta, para que la sección enseñe cómo es el juego.
 */
export function ChallengeTeaser() {
  const firstQuestion = buildQuestionViews()[0]!;

  return (
    <section aria-labelledby="challenge-title" className="py-24 lg:py-32">
      <Container className="grid items-center gap-14 lg:grid-cols-12 lg:gap-10">
        <div className="lg:col-span-5">
          <SectionHeading id="challenge-title" title="¿Qué estilo va contigo?">
            <p>
              Seis preguntas con imágenes y un resultado con los servicios que encajan con lo que
              has elegido. Dos minutos, sin registro.
            </p>
          </SectionHeading>
          <ButtonLink href={routes.challenge.href} variant="outline" className="reveal mt-10">
            Jugar al Beauty Challenge
          </ButtonLink>
        </div>

        <ul
          aria-hidden="true"
          className="grid grid-cols-4 gap-3 sm:gap-5 lg:col-span-6 lg:col-start-7"
        >
          {firstQuestion.options.map((option, index) => (
            <li key={option.id} className={index % 2 === 1 ? "reveal translate-y-10" : "reveal"}>
              <OptionVisual visual={option.visual} sizes="(min-width: 1024px) 12vw, 22vw" />
              <p className="text-ink-soft mt-3 text-xs sm:text-sm">{option.label}</p>
            </li>
          ))}
        </ul>
      </Container>
    </section>
  );
}
