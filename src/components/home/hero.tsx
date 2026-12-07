import { Container } from "@/components/layout/container";
import { SalonImage } from "@/components/media/salon-image";
import { ButtonLink } from "@/components/ui/button";
import { routes } from "@/config/routes";

/**
 * Hero: el espejo en arco es el elemento protagonista. Única secuencia de entrada orquestada de la
 * página: el arco se descubre de abajo arriba mientras la imagen se asienta y el texto sube.
 * Todo en CSS (sin JavaScript); con «reducir movimiento» aparece estático.
 */
export function Hero() {
  return (
    <section aria-labelledby="hero-title" className="relative overflow-hidden">
      <Container className="grid items-center gap-12 pt-10 pb-20 md:pt-14 lg:grid-cols-12 lg:gap-8 lg:pt-16 lg:pb-28">
        <div className="lg:col-span-6 xl:col-span-6">
          <h1 id="hero-title" className="text-display">
            <span className="motion-rise block [animation-delay:0.35s]">Cortamos,</span>
            <span className="motion-rise block [animation-delay:0.5s]">coloreamos</span>
            <span className="motion-rise block [animation-delay:0.65s]">y cuidamos.</span>
          </h1>
          <p className="motion-rise text-lede text-ink-soft mt-8 max-w-lg [animation-delay:0.9s]">
            Peluquería, barbería, uñas y estética para cualquier persona, en un mismo salón del
            centro de Madrid. Tú solo tienes que sentarte.
          </p>
          <div className="motion-rise mt-10 flex flex-wrap gap-3 [animation-delay:1.05s]">
            <ButtonLink href={routes.booking.href}>Reservar cita</ButtonLink>
            <ButtonLink href={routes.services.href} variant="outline">
              Ver servicios
            </ButtonLink>
          </div>
        </div>

        <div className="relative mx-auto w-full max-w-md sm:max-w-lg lg:col-span-6 lg:max-w-none xl:col-span-5 xl:col-start-8">
          {/* Anillo flotante: eco del espejo, puramente decorativo. */}
          <div
            aria-hidden="true"
            className="motion-drift border-champagne/70 absolute -top-8 -left-10 hidden size-40 rounded-full border sm:block lg:-left-16 lg:size-56"
          />
          <div className="motion-arch relative">
            <SalonImage
              imageKey="hero.main"
              priority
              sizes="(min-width: 1280px) 40vw, (min-width: 1024px) 48vw, (min-width: 640px) 32rem, 90vw"
              className="arch"
              imageClassName="motion-settle"
            />
            {/* Marco interior: el filo del espejo. */}
            <div
              aria-hidden="true"
              className="border-cream/60 pointer-events-none absolute inset-3 rounded-t-full border"
            />
          </div>
        </div>
      </Container>
    </section>
  );
}
