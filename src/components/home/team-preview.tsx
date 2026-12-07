import Link from "next/link";

import { Container } from "@/components/layout/container";
import { SectionHeading } from "@/components/layout/section-heading";
import { SalonImage } from "@/components/media/salon-image";
import { routes } from "@/config/routes";
import { isImageKey } from "@/content/images";
import { getProfessionals } from "@/modules/team/team-repository";

/** Presentación del equipo: retratos en arco, el mismo espejo del hero. */
export function TeamPreview() {
  const team = getProfessionals();

  return (
    <section aria-labelledby="equipo-title" className="bg-cream-deep py-24 lg:py-32">
      <Container>
        <div className="flex flex-col gap-6 md:flex-row md:items-end md:justify-between">
          <SectionHeading id="equipo-title" title="Quién te atiende">
            <p>
              {team.length} profesionales, cada uno con su especialidad. Equipo ficticio de
              demostración.
            </p>
          </SectionHeading>
          <Link
            href={routes.team.href}
            className="reveal border-ink hover:border-bronze hover:text-bronze shrink-0 self-start border-b pb-1 font-medium transition-colors md:self-auto"
          >
            Conocer al equipo
          </Link>
        </div>

        <ul className="mt-14 grid grid-cols-2 gap-x-5 gap-y-10 sm:grid-cols-3 lg:grid-cols-5">
          {team.map((person) => (
            <li key={person.slug} className="reveal group">
              {isImageKey(person.imageKey) ? (
                <SalonImage
                  imageKey={person.imageKey}
                  sizes="(min-width: 1024px) 17vw, (min-width: 640px) 30vw, 45vw"
                  className="arch"
                  imageClassName="transition-transform duration-700 ease-out group-hover:scale-105"
                />
              ) : null}
              <h3 className="mt-5 text-[1.375rem] leading-tight">{person.name}</h3>
              <p className="text-ink-soft mt-1 text-[0.9375rem]">{person.specialty}</p>
            </li>
          ))}
        </ul>
      </Container>
    </section>
  );
}
