import Link from "next/link";

import { Container } from "@/components/layout/container";
import { SectionHeading } from "@/components/layout/section-heading";
import { OpeningHours } from "@/components/salon/opening-hours";
import { routes } from "@/config/routes";
import { getSiteData } from "@/modules/site/server";

/** Ubicación y horarios, leídos de la configuración del salón (fuente única). */
export async function VisitUs() {
  const { salon } = await getSiteData();
  return (
    <section aria-labelledby="visitanos-title" className="py-24 lg:py-32">
      <Container className="grid gap-14 lg:grid-cols-12 lg:gap-10">
        <div className="lg:col-span-5">
          <SectionHeading id="visitanos-title" title="Dónde estamos">
            <p>Dirección y teléfonos ficticios de demostración.</p>
          </SectionHeading>

          <address className="reveal mt-10 space-y-6 not-italic">
            <div>
              <p className="text-bronze text-sm font-semibold">Dirección</p>
              <p className="text-subtitle font-display mt-1">
                {salon.address.street}
                <br />
                {salon.address.postalCode} {salon.address.city}
              </p>
            </div>
            <div className="grid gap-6 sm:grid-cols-2">
              <div>
                <p className="text-bronze text-sm font-semibold">Teléfono</p>
                <p className="mt-1 tabular-nums">{salon.phoneDisplay}</p>
              </div>
              <div>
                <p className="text-bronze text-sm font-semibold">WhatsApp</p>
                <p className="mt-1 tabular-nums">{salon.whatsappDisplay}</p>
              </div>
            </div>
          </address>

          <Link
            href={routes.contact.href}
            className="reveal border-ink gold-pill text-pill hover:text-ink focus-visible:text-ink mt-10 inline-block border-b pb-1 font-medium transition-colors hover:border-transparent"
          >
            Cómo llegar y contacto
          </Link>
        </div>

        <div className="reveal lg:col-span-5 lg:col-start-8">
          <h3 className="text-subtitle">Horario</h3>
          <OpeningHours hours={salon.openingHours} className="mt-4" />
        </div>
      </Container>
    </section>
  );
}
