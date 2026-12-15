import { Container } from "@/components/layout/container";
import { SectionHeading } from "@/components/layout/section-heading";
import { SalonImage } from "@/components/media/salon-image";
import { getCategoryCount } from "@/modules/catalog/catalog-repository";
import { getSiteData } from "@/modules/site/server";
import { getProfessionals } from "@/modules/team/team-repository";

/** Presentación del establecimiento. Los datos de la lista salen de la carta, el equipo y el horario vigentes. */
export async function SalonIntro() {
  const data = await getSiteData();
  const { salon } = data;
  const openDays = salon.openingHours.filter((entry) => entry.ranges.length > 0).length;

  const facts = [
    {
      term: "Especialidades",
      detail: `${getCategoryCount(data)} áreas, del corte a la estética facial`,
    },
    { term: "Equipo", detail: `${getProfessionals(data).length} profesionales con agenda propia` },
    { term: "Horario", detail: `${openDays} días a la semana, con cita previa` },
  ];

  return (
    <section aria-labelledby="salon-title" className="bg-cream-deep py-24 lg:py-32">
      <Container className="grid items-center gap-14 lg:grid-cols-12 lg:gap-10">
        <SalonImage
          imageKey="salon.interior"
          sizes="(min-width: 1024px) 38vw, 90vw"
          className="reveal rounded-sm lg:col-span-5"
        />

        <div className="lg:col-span-6 lg:col-start-7">
          <SectionHeading id="salon-title" title="Un salón sin secciones para él o para ella">
            <p>
              En {salon.name} no hay una carta para hombres y otra para mujeres: hay cabellos,
              pieles y uñas distintas, y un equipo que sabe tratarlas. Pides lo que quieres y te
              explicamos cómo conseguirlo.
            </p>
          </SectionHeading>

          <dl className="mt-12 grid gap-6 sm:grid-cols-3">
            {facts.map((fact) => (
              <div key={fact.term} className="reveal border-ink/20 border-t pt-4">
                <dt className="text-bronze text-sm font-semibold">{fact.term}</dt>
                <dd className="text-ink-soft mt-1">{fact.detail}</dd>
              </div>
            ))}
          </dl>
        </div>
      </Container>
    </section>
  );
}
