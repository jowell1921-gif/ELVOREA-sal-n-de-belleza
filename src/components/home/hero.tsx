import { Container } from "@/components/layout/container";
import { SalonImage } from "@/components/media/salon-image";
import { ButtonLink } from "@/components/ui/button";
import { routes } from "@/config/routes";

/**
 * Hero «fila de espejos» (E-027, propuesta C; provisional hasta que el propietario la cierre).
 * Arriba, tres espejos en arco de distinta altura, como la fila de espejos dorados del salón,
 * apoyados sobre un tocador (la línea fina); debajo, el titular centrado. Única secuencia de entrada
 * orquestada de la página: se descubre el espejo central, después los laterales, y sube el texto.
 * Todo en CSS (sin JavaScript); con «reducir movimiento» aparece estático.
 */
export function Hero() {
  return (
    <section aria-labelledby="hero-title" className="relative overflow-hidden">
      <Container className="pt-14 pb-20 text-center md:pt-18 lg:pt-24 lg:pb-28">
        {/*
          Fila de espejos: el central, más alto; los laterales, más bajos. Los `sizes` piden el doble
          del ancho real (como en una pantalla Retina): son las fotos protagonistas y, pintadas a
          tamaño justo, se veían blandas en pantallas normales (E-028).
        */}
        <div className="relative mx-auto max-w-4xl">
          <div className="grid grid-cols-[1fr_1.45fr_1fr] items-end gap-3 sm:gap-6 lg:gap-8">
            <Mirror
              imageKey="hero.left"
              delay="[animation-delay:0.4s]"
              aspect="aspect-[5/8]"
              sizes="(min-width: 896px) 30rem, 54vw"
            />
            <div className="relative">
              <Mirror
                imageKey="hero.main"
                priority
                delay="[animation-delay:0.1s]"
                aspect="aspect-[5/7]"
                sizes="(min-width: 896px) 44rem, 80vw"
              />
              <BrandSeal />
            </div>
            <Mirror
              imageKey="hero.right"
              delay="[animation-delay:0.55s]"
              aspect="aspect-[5/8]"
              sizes="(min-width: 896px) 30rem, 54vw"
            />
          </div>
          {/* El tocador: una línea champagne sobre la que se apoyan los espejos. */}
          <div aria-hidden="true" className="bg-champagne/70 mt-0 h-px w-full" />
        </div>

        <h1 id="hero-title" className="text-display mt-12 lg:mt-16">
          <span className="motion-rise block [animation-delay:0.7s]">Entra como eres.</span>
          <span className="motion-rise block [animation-delay:0.85s]">Sal como quieras.</span>
        </h1>
        <p className="motion-rise text-lede text-ink-soft mx-auto mt-8 max-w-xl [animation-delay:1s]">
          Peluquería, barbería, uñas y estética para cualquier persona, en un mismo salón del centro
          de Madrid. Tú solo tienes que sentarte.
        </p>
        <div
          data-hero-actions=""
          className="motion-rise mt-10 flex flex-wrap justify-center gap-3 [animation-delay:1.15s]"
        >
          <ButtonLink href={routes.booking.href}>Reservar cita</ButtonLink>
          <ButtonLink href={routes.services.href} variant="outline">
            Ver servicios
          </ButtonLink>
        </div>
      </Container>
    </section>
  );
}

type MirrorProps = {
  imageKey: "hero.main" | "hero.left" | "hero.right";
  sizes: string;
  delay: string;
  /** Proporción del espejo: los laterales, más estrechos y altos que la foto original. */
  aspect: string;
  priority?: boolean;
};

/** Un espejo en arco con su filo interior. */
function Mirror({ imageKey, sizes, delay, aspect, priority }: MirrorProps) {
  return (
    <div className={`motion-arch relative ${delay}`}>
      <SalonImage
        imageKey={imageKey}
        priority={priority}
        sizes={sizes}
        keepAspect={false}
        // La proporción coincide con la declarada en el registro (images.ts), que decide la
        // resolución que se pide.
        className={`arch ${aspect}`}
        imageClassName="motion-settle"
      />
      <div
        aria-hidden="true"
        className="border-cream/60 pointer-events-none absolute inset-2 rounded-t-full border sm:inset-3"
      />
    </div>
  );
}

/**
 * Sello de la marca (E-026): una «E» en oro pulido dentro de un anillo con el nombre del salón, que
 * gira despacio. Flota y «respira» entre el espejo izquierdo y el central. Decorativo: la marca ya
 * la nombra el logotipo de la cabecera.
 */
function BrandSeal() {
  return (
    <div
      aria-hidden="true"
      className="motion-drift absolute -top-8 -left-12 z-10 size-[4.75rem] sm:-top-12 sm:-left-24 sm:size-36 lg:-top-16 lg:-left-28 lg:size-44"
    >
      <div className="motion-breathe border-champagne/80 bg-cream/85 relative size-full rounded-full border shadow-[0_18px_40px_-24px_rgb(25_24_23/0.45)] backdrop-blur-sm">
        <svg viewBox="0 0 200 200" className="motion-spin-slow absolute inset-0 size-full">
          <defs>
            <path id="hero-seal-path" d="M100,100 m-76,0 a76,76 0 1,1 152,0 a76,76 0 1,1 -152,0" />
          </defs>
          <text className="fill-bronze font-sans text-[12.5px] font-medium">
            <textPath href="#hero-seal-path" textLength="476" lengthAdjust="spacing">
              ELVOREA · SALÓN UNISEX · MADRID ·
            </textPath>
          </text>
        </svg>
        <span className="border-champagne/60 absolute inset-[24%] rounded-full border" />
        <span className="absolute inset-0 flex items-center justify-center">
          <span className="font-display wordmark-gold translate-y-[0.03em] pr-[0.04em] text-[1.5rem] leading-none font-medium italic sm:text-[3rem] lg:text-[3.75rem]">
            E
          </span>
        </span>
      </div>
    </div>
  );
}
