import { LoaderCircle } from "lucide-react";
import { Suspense } from "react";

import { BookingWizard } from "@/components/booking/booking-wizard";
import { Container } from "@/components/layout/container";
import { PageHeader } from "@/components/layout/page-header";
import { routes } from "@/config/routes";
import { salon } from "@/content/salon";
import { buildPageMetadata } from "@/lib/seo";
import { buildBookingCatalog } from "@/modules/booking/booking-catalog";
import { getSiteData } from "@/modules/site/server";

export const metadata = buildPageMetadata({
  title: "Reservar cita online",
  description: `Reserva tu cita en ${salon.name}: elige servicio, profesional, día y hora con la disponibilidad real de la agenda.`,
  path: routes.booking.href,
});

/**
 * La página es estática; el asistente se ejecuta en el navegador (lee la URL y consulta la agenda
 * a la API). Mientras carga, se muestra un aviso en lugar de un hueco vacío.
 */
export default async function BookingPage() {
  return (
    <>
      <PageHeader
        title="Reserva tu cita"
        breadcrumbs={[{ name: "Reservar", path: routes.booking.href }]}
      >
        <p>
          Siete pasos y menos de dos minutos. Ves la disponibilidad real de cada profesional y
          confirmas tu correo con un código, sin contraseñas.
        </p>
      </PageHeader>
      <Container className="pb-24 lg:pb-32">
        <Suspense
          fallback={
            <p className="text-ink-soft flex items-center gap-2">
              <LoaderCircle
                aria-hidden="true"
                className="size-4 animate-spin motion-reduce:animate-none"
              />
              Cargando la reserva…
            </p>
          }
        >
          <BookingWizard catalog={buildBookingCatalog(await getSiteData())} />
        </Suspense>
      </Container>
    </>
  );
}
