import Link from "next/link";

import { bookingHref } from "@/config/routes";
import type { Professional, Service } from "@/content/schemas";
import { formatDuration, formatPrice } from "@/lib/format";

/**
 * Carta de servicios de una categoría: nombre, precio, duración, descripción y profesionales. Cada
 * profesional y el enlace final llevan a la reserva con el servicio (y el profesional) ya elegidos.
 */
export function ServiceList({
  services,
  professionals,
}: {
  services: Service[];
  /** Equipo vigente (instantánea de la web), en su orden. */
  professionals: Professional[];
}) {
  return (
    <ul className="divide-ink/15 border-ink/15 divide-y border-y">
      {services.map((service) => {
        const team = professionals.filter((person) =>
          service.professionalSlugs.includes(person.slug),
        );
        return (
          <li key={service.slug} id={service.slug} className="group scroll-mt-28 py-8">
            <div className="flex items-baseline gap-3">
              <h3 className="text-subtitle">{service.name}</h3>
              <span aria-hidden="true" className="leader group-hover:border-champagne" />
              <p className="shrink-0 text-lg tabular-nums">
                {formatPrice(service.priceCents, service.priceFrom)}
              </p>
            </div>
            <p className="text-ink-soft mt-2 max-w-2xl">{service.description}</p>
            <dl className="mt-4 flex flex-wrap gap-x-8 gap-y-2 text-[0.9375rem]">
              <div className="flex gap-2">
                <dt className="text-ink-soft">Duración</dt>
                <dd>{formatDuration(service.durationMinutes)}</dd>
              </div>
              <div className="flex gap-2">
                <dt className="text-ink-soft">
                  {team.length === 1 ? "Profesional" : "Profesionales"}
                </dt>
                <dd>
                  {team.map((person, index) => (
                    <span key={person.slug}>
                      {index > 0 ? ", " : null}
                      <Link
                        href={bookingHref({ service: service.slug, professional: person.slug })}
                        className="decoration-sand hover:text-bronze hover:decoration-bronze underline underline-offset-4"
                      >
                        {person.name}
                      </Link>
                    </span>
                  ))}
                </dd>
              </div>
            </dl>
            <Link
              href={bookingHref({ service: service.slug })}
              className="border-ink gold-pill text-pill hover:text-ink focus-visible:text-ink mt-5 inline-block border-b pb-0.5 text-[0.9375rem] font-medium transition-colors hover:border-transparent"
            >
              Reservar {service.name.toLowerCase()}
            </Link>
          </li>
        );
      })}
    </ul>
  );
}
