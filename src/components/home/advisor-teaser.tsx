import { Container } from "@/components/layout/container";
import { SectionHeading } from "@/components/layout/section-heading";
import { SalonImage } from "@/components/media/salon-image";

/**
 * Presentación del Beauty Advisor. El asistente se construye en la Fase 7: hasta entonces la
 * sección lo anuncia como «próximamente» y no ofrece ningún botón sin funcionalidad.
 */
const examples = [
  "¿Qué diferencia hay entre unas mechas y un balayage?",
  "Tengo el pelo fino, ¿qué corte me recomendáis?",
  "¿Cuánto dura una manicura semipermanente?",
];

export function AdvisorTeaser() {
  return (
    <section aria-labelledby="advisor-title" className="py-24 lg:py-32">
      <Container className="grid items-center gap-14 lg:grid-cols-12 lg:gap-10">
        <div className="lg:col-span-6">
          <p className="reveal border-bronze/50 text-bronze mb-5 inline-block rounded-full border px-3 py-1 text-sm">
            Próximamente
          </p>
          <SectionHeading id="advisor-title" title="Beauty Advisor, tu asesor de belleza">
            <p>
              Un asistente virtual que conoce la carta del salón: te explica los servicios, compara
              tratamientos y te orienta antes de reservar. No sustituye la opinión de un profesional
              ni hace diagnósticos.
            </p>
          </SectionHeading>
          <ul className="mt-10 space-y-3" aria-label="Ejemplos de preguntas">
            {examples.map((example) => (
              <li
                key={example}
                className="reveal bg-cream-deep w-fit max-w-full rounded-2xl rounded-bl-sm px-5 py-3 text-[0.9375rem]"
              >
                {example}
              </li>
            ))}
          </ul>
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
