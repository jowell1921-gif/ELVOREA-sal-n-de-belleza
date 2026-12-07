import { Container } from "@/components/layout/container";
import { SectionHeading } from "@/components/layout/section-heading";
import { SalonImage } from "@/components/media/salon-image";
import { ButtonLink } from "@/components/ui/button";
import { routes } from "@/config/routes";

/**
 * Presentación del Beauty Club. Los niveles sí son una secuencia (se avanza de uno a otro), por eso
 * se numeran. Sin cifras de visitas ni descuentos: los umbrales y beneficios concretos serán
 * configurables desde administración (Fase 5) y no se inventan aquí.
 */
const tiers = [
  {
    name: "Essential",
    description:
      "Desde tu primera visita. Novedades del salón, promociones para miembros y un detalle en tu cumpleaños.",
  },
  {
    name: "Premium",
    description:
      "Al alcanzar las visitas necesarias. Acceso anticipado a promociones y ventajas en tratamientos seleccionados.",
  },
  {
    name: "VIP",
    description:
      "Para quien vuelve con constancia. Atención preferente, experiencias exclusivas e invitaciones a eventos del salón.",
  },
];

export function BeautyClubTeaser() {
  return (
    <section aria-labelledby="club-title" className="theme-dark bg-ink text-cream py-24 lg:py-32">
      <Container className="grid gap-14 lg:grid-cols-12 lg:gap-10">
        <div className="lg:col-span-5">
          <SectionHeading id="club-title" title="Beauty Club">
            <p>
              Una membresía que avanza con tus visitas, no con puntos. Cuanto más constante eres,
              más se abre tu nivel.
            </p>
          </SectionHeading>
          <ButtonLink href={routes.club.href} variant="light" className="reveal mt-10">
            Conocer el Beauty Club
          </ButtonLink>
          <SalonImage
            imageKey="beauty.club"
            sizes="(min-width: 1024px) 30vw, 0px"
            className="reveal arch mt-14 hidden max-w-sm opacity-90 lg:block"
          />
        </div>

        <ol className="lg:col-span-6 lg:col-start-7 lg:self-center">
          {tiers.map((tier, index) => (
            <li
              key={tier.name}
              className="reveal border-cream/15 grid grid-cols-[3rem_1fr] gap-x-4 border-t py-9 last:border-b sm:grid-cols-[4.5rem_1fr]"
            >
              <span
                aria-hidden="true"
                className="font-display text-champagne text-[2.5rem] leading-none sm:text-[3.25rem]"
              >
                {index + 1}
              </span>
              <div>
                <h3 className="text-subtitle">{tier.name}</h3>
                <p className="text-cream/75 mt-2 max-w-md">{tier.description}</p>
              </div>
            </li>
          ))}
        </ol>
      </Container>
    </section>
  );
}
