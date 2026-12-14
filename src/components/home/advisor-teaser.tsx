import { Sparkles } from "lucide-react";

import { AdvisorQuestionButton } from "@/components/advisor/advisor-question-button";
import { Container } from "@/components/layout/container";
import { SectionHeading } from "@/components/layout/section-heading";
import { SalonImage } from "@/components/media/salon-image";
import { advisorSuggestions } from "@/content/advisor";

/**
 * Presentación del Beauty Advisor (Fase 7, E-029). Las preguntas de ejemplo son botones: abren el
 * asistente y le envían la pregunta, así la sección se prueba con un toque.
 */
const examples = advisorSuggestions.slice(0, 3);

export function AdvisorTeaser() {
  return (
    <section aria-labelledby="advisor-title" className="py-24 lg:py-32">
      <Container className="grid items-center gap-14 lg:grid-cols-12 lg:gap-10">
        <div className="lg:col-span-6">
          <SectionHeading id="advisor-title" title="Beauty Advisor, tu asesor de belleza">
            <p>
              Un asistente virtual que conoce la carta del salón: te explica los servicios, compara
              tratamientos y te orienta antes de reservar. No sustituye la opinión de un profesional
              ni hace diagnósticos.
            </p>
          </SectionHeading>
          <ul className="mt-10 space-y-3" aria-label="Pregúntale, por ejemplo">
            {examples.map((example) => (
              <li key={example} className="reveal">
                <AdvisorQuestionButton
                  question={example}
                  className="gold-pill bg-cream-deep hover:text-ink focus-visible:text-ink w-fit max-w-full rounded-2xl rounded-bl-sm px-5 py-3 text-left text-[0.9375rem]"
                >
                  {example}
                </AdvisorQuestionButton>
              </li>
            ))}
          </ul>
          <AdvisorQuestionButton className="reveal gold-pill bg-ink text-cream hover:text-ink focus-visible:text-ink mt-10 inline-flex h-12 items-center gap-2.5 px-7 text-[0.9375rem] font-medium">
            <Sparkles aria-hidden="true" className="size-4" strokeWidth={1.75} />
            Hablar con el Beauty Advisor
          </AdvisorQuestionButton>
        </div>

        <SalonImage
          imageKey="beauty.advisor"
          sizes="(min-width: 1024px) 38vw, 90vw"
          className="reveal rounded-sm lg:col-span-5 lg:col-start-8"
        />
      </Container>
    </section>
  );
}
