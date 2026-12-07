import Link from "next/link";

import { Container } from "@/components/layout/container";
import { PageHeader } from "@/components/layout/page-header";
import { SalonImage } from "@/components/media/salon-image";
import { ButtonLink } from "@/components/ui/button";
import { bookingHref, routes, serviceCategoryHref } from "@/config/routes";
import { isImageKey } from "@/content/images";
import { buildPageMetadata } from "@/lib/seo";
import { getServicesByProfessional } from "@/modules/catalog/catalog-repository";
import { getProfessionals } from "@/modules/team/team-repository";

export const metadata = buildPageMetadata({
  title: "Equipo",
  description:
    "Conoce a las y los profesionales del salón: especialidad, experiencia y servicios que realiza cada uno. Reserva directamente con quien prefieras.",
  path: routes.team.href,
});

export default function TeamPage() {
  const team = getProfessionals();

  return (
    <>
      <PageHeader title="El equipo" breadcrumbs={[{ name: "Equipo", path: routes.team.href }]}>
        <p>
          Cada profesional tiene su agenda y su especialidad. Al reservar puedes elegir con quién
          quieres tu cita. Equipo ficticio de demostración.
        </p>
      </PageHeader>

      <Container className="pb-24 lg:pb-32">
        <ul className="space-y-20 lg:space-y-28">
          {team.map((person, index) => {
            const services = getServicesByProfessional(person.slug);
            const isEven = index % 2 === 0;
            return (
              <li
                key={person.slug}
                id={person.slug}
                aria-labelledby={`${person.slug}-name`}
                className="grid scroll-mt-28 items-center gap-10 md:grid-cols-12 md:gap-8"
              >
                {isImageKey(person.imageKey) ? (
                  <SalonImage
                    imageKey={person.imageKey}
                    sizes="(min-width: 768px) 34vw, 80vw"
                    className={
                      isEven
                        ? "reveal arch max-w-sm md:col-span-4 md:max-w-none"
                        : "reveal arch max-w-sm md:order-2 md:col-span-4 md:col-start-9 md:max-w-none"
                    }
                  />
                ) : null}

                <div
                  className={
                    isEven
                      ? "reveal md:col-span-7 md:col-start-6"
                      : "reveal md:col-span-7 md:col-start-1"
                  }
                >
                  <h2 id={`${person.slug}-name`} className="text-title">
                    {person.name}
                  </h2>
                  <p className="text-bronze mt-3 text-lg">{person.specialty}</p>
                  <p className="text-lede text-ink-soft mt-5 max-w-xl">{person.bio}</p>
                  <p className="text-ink-soft mt-4">
                    {person.yearsOfExperience} años de experiencia
                  </p>

                  <h3 className="mt-8 font-sans text-sm font-semibold">Servicios que realiza</h3>
                  <ul className="mt-3 flex flex-wrap gap-2">
                    {services.map((service) => (
                      <li key={service.slug}>
                        <Link
                          href={`${serviceCategoryHref(service.categorySlug)}#${service.slug}`}
                          className="border-ink/20 hover:border-bronze hover:text-bronze inline-block rounded-full border px-4 py-1.5 text-[0.9375rem] transition-colors"
                        >
                          {service.name}
                        </Link>
                      </li>
                    ))}
                  </ul>

                  <ButtonLink href={bookingHref({ professional: person.slug })} className="mt-8">
                    Reservar con {person.name.split(" ")[0]}
                  </ButtonLink>
                </div>
              </li>
            );
          })}
        </ul>
      </Container>
    </>
  );
}
