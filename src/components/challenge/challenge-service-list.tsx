import Link from "next/link";

import type { ChallengeServiceView } from "@/modules/challenge/challenge-view";

/** Servicios recomendados con el formato de la carta: nombre, línea de puntos y precio. */
type ChallengeServiceListProps = {
  services: ChallengeServiceView[];
  /** Nivel del nombre de cada servicio, un nivel por debajo del titular de la lista. */
  itemHeading?: "h3" | "h4";
};

export function ChallengeServiceList({
  services,
  itemHeading: Heading = "h3",
}: ChallengeServiceListProps) {
  return (
    <ul className="divide-sand border-sand divide-y border-y">
      {services.map((service) => (
        <li key={service.slug} className="group py-5">
          <div className="flex items-baseline gap-3">
            <Heading className="text-xl">{service.name}</Heading>
            <span aria-hidden="true" className="leader group-hover:border-champagne" />
            <p className="shrink-0 tabular-nums">{service.price}</p>
          </div>
          <div className="mt-2 flex items-center justify-between gap-4">
            <p className="text-ink-soft text-[0.9375rem]">{service.duration}</p>
            <Link
              href={service.bookingHref}
              className="text-bronze gold-pill text-pill hover:text-ink focus-visible:text-ink shrink-0 text-[0.9375rem] font-medium"
              aria-label={`Reservar ${service.name}`}
            >
              Reservar
            </Link>
          </div>
        </li>
      ))}
    </ul>
  );
}
