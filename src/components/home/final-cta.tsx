import { Container } from "@/components/layout/container";
import { ButtonLink } from "@/components/ui/button";
import { routes } from "@/config/routes";

/** Llamada a la acción final, sobre champagne (contraste del texto negro: 7,8:1). */
export function FinalCta() {
  return (
    <section
      aria-labelledby="cta-title"
      className="bg-champagne relative overflow-hidden py-24 lg:py-32"
    >
      {/* Arco decorativo: el espejo vuelve a aparecer al cerrar la página. */}
      <div
        aria-hidden="true"
        className="border-ink/15 absolute -right-24 -bottom-40 h-[28rem] w-[20rem] rounded-t-full border sm:right-10 lg:right-24"
      />
      <Container className="relative">
        <div className="reveal max-w-3xl">
          <h2 id="cta-title" className="text-display">
            ¿Te guardamos un sitio esta semana?
          </h2>
          <p className="text-lede text-ink/80 mt-6 max-w-xl">
            Elige servicio, profesional y hora. Te confirmamos la cita por correo.
          </p>
          <ButtonLink href={routes.booking.href} className="mt-10">
            Reservar cita
          </ButtonLink>
        </div>
      </Container>
    </section>
  );
}
