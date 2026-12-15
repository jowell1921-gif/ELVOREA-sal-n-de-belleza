import Link from "next/link";

import { Container } from "@/components/layout/container";
import { SectionHeading } from "@/components/layout/section-heading";
import { SalonImage } from "@/components/media/salon-image";
import { routes } from "@/config/routes";
import { formatDuration, formatPrice } from "@/lib/format";
import { getFeaturedByCategory } from "@/modules/catalog/catalog-repository";
import { getSiteData } from "@/modules/site/server";

/**
 * Servicios destacados presentados como la carta de precios de un salón: nombre, línea de puntos
 * y precio. Más propio del oficio que una rejilla de tarjetas iguales.
 */
export async function FeaturedServices() {
  const categories = getFeaturedByCategory(await getSiteData());

  return (
    <section aria-labelledby="servicios-title" className="py-24 lg:py-32">
      <Container className="grid gap-14 lg:grid-cols-12 lg:gap-10">
        <div className="lg:col-span-4">
          <div className="lg:sticky lg:top-28">
            <SectionHeading id="servicios-title" title="De la carta">
              <p>Una selección de lo que hacemos cada día. Precios ficticios de demostración.</p>
            </SectionHeading>
            <SalonImage
              imageKey="salon.detail"
              sizes="(min-width: 1024px) 28vw, 0px"
              className="reveal mt-10 hidden rounded-sm lg:block"
            />
          </div>
        </div>

        <div className="lg:col-span-7 lg:col-start-6">
          {categories.map((category) => (
            <div
              key={category.slug}
              className="reveal border-ink/15 border-t py-8 first:border-t-0 first:pt-0"
            >
              <h3 className="text-bronze font-sans text-sm font-semibold">{category.name}</h3>
              <ul className="mt-3">
                {category.services.map((service) => (
                  <li key={service.slug} className="group py-3">
                    <div className="flex items-baseline gap-3">
                      <span className="font-display text-subtitle">{service.name}</span>
                      <span aria-hidden="true" className="leader group-hover:border-champagne" />
                      <span className="shrink-0 tabular-nums">
                        {formatPrice(service.priceCents, service.priceFrom)}
                      </span>
                    </div>
                    <p className="text-ink-soft mt-1 max-w-xl text-[0.9375rem]">
                      {service.description}{" "}
                      <span className="whitespace-nowrap">
                        Duración: {formatDuration(service.durationMinutes)}.
                      </span>
                    </p>
                  </li>
                ))}
              </ul>
            </div>
          ))}

          <Link
            href={routes.services.href}
            className="border-ink gold-pill text-pill hover:text-ink focus-visible:text-ink mt-6 inline-block border-b pb-1 font-medium transition-colors hover:border-transparent"
          >
            Ver la carta completa
          </Link>
        </div>
      </Container>
    </section>
  );
}
