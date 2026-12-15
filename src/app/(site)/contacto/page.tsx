import { ContactForm } from "@/components/contact/contact-form";
import { LocationMap } from "@/components/contact/location-map";
import { Container } from "@/components/layout/container";
import { PageHeader } from "@/components/layout/page-header";
import { OpeningHours } from "@/components/salon/opening-hours";
import { JsonLd } from "@/components/seo/json-ld";
import { ButtonLink } from "@/components/ui/button";
import { bookingHref, routes } from "@/config/routes";
import { salon as brand } from "@/content/salon";
import { getSiteData } from "@/modules/site/server";
import { buildOsmLinkUrl } from "@/lib/maps";
import { buildPageMetadata } from "@/lib/seo";
import { buildBeautySalonJsonLd } from "@/lib/structured-data";

export const metadata = buildPageMetadata({
  title: "Contacto, horario y ubicación",
  description: `Dirección, teléfono, WhatsApp, horario y mapa de ${brand.name}. Escríbenos o reserva tu cita online.`,
  path: routes.contact.href,
});

export default async function ContactPage() {
  const { salon } = await getSiteData();
  const fullAddress = `${salon.address.street}, ${salon.address.postalCode} ${salon.address.city}`;

  return (
    <>
      <JsonLd data={buildBeautySalonJsonLd(await getSiteData())} />
      <PageHeader
        title="Contacto y ubicación"
        breadcrumbs={[{ name: "Contacto", path: routes.contact.href }]}
      >
        <p>
          Ven a vernos, escríbenos o reserva directamente. Dirección, teléfonos y ubicación
          ficticios de demostración.
        </p>
      </PageHeader>

      <Container className="grid gap-16 pb-24 lg:grid-cols-12 lg:gap-10 lg:pb-32">
        <section aria-labelledby="datos-title" className="lg:col-span-5">
          <h2 id="datos-title" className="sr-only">
            Datos de contacto
          </h2>
          <address className="space-y-6 not-italic">
            <div>
              <p className="text-bronze text-sm font-semibold">Dirección</p>
              <p className="font-display text-subtitle mt-1">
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
              <div className="sm:col-span-2">
                <p className="text-bronze text-sm font-semibold">Correo electrónico</p>
                <p className="mt-1">{salon.email}</p>
              </div>
            </div>
          </address>
          <p className="text-ink-soft mt-4 text-sm">
            En esta demostración los teléfonos y el correo no están activos: se muestran sin enlace
            para no dirigir a números o buzones reales.
          </p>

          <h2 className="text-subtitle mt-12">Horario</h2>
          <OpeningHours hours={salon.openingHours} className="mt-4" />

          <ButtonLink href={bookingHref()} className="mt-10">
            Reservar cita
          </ButtonLink>
        </section>

        <div className="space-y-16 lg:col-span-6 lg:col-start-7">
          <section aria-labelledby="mapa-title">
            <h2 id="mapa-title" className="text-title">
              Cómo llegar
            </h2>
            <div className="mt-6">
              <LocationMap
                latitude={salon.geo.latitude}
                longitude={salon.geo.longitude}
                label={fullAddress}
              />
            </div>
            <p className="text-ink-soft mt-3 text-sm">
              Punto de referencia en el centro de {salon.address.city}: la dirección del salón es
              ficticia.{" "}
              <a
                href={buildOsmLinkUrl(salon.geo.latitude, salon.geo.longitude)}
                className="hover:text-bronze underline underline-offset-4"
              >
                Abrir en OpenStreetMap
              </a>
            </p>
          </section>

          <ContactForm />
        </div>
      </Container>
    </>
  );
}
