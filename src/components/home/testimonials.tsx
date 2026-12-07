import { Container } from "@/components/layout/container";
import { SectionHeading } from "@/components/layout/section-heading";
import { testimonials } from "@/content/testimonials";
import { getServiceBySlug } from "@/modules/catalog/catalog-repository";
import { cn } from "@/lib/utils";

/** Opiniones FICTICIAS (E-002): la sección lo indica de forma visible. */
export function Testimonials() {
  return (
    <section aria-labelledby="opiniones-title" className="bg-cream-deep py-24 lg:py-32">
      <Container>
        <SectionHeading id="opiniones-title" title="Lo que cuentan al salir">
          <p>Opiniones ficticias, escritas para esta demostración.</p>
        </SectionHeading>

        <div className="mt-14 grid gap-x-10 gap-y-12 lg:grid-cols-12">
          {testimonials.map((testimonial, index) => {
            const service = getServiceBySlug(testimonial.serviceSlug);
            const isFeatured = index === 0;
            return (
              <figure
                key={testimonial.id}
                className={cn(
                  "reveal",
                  isFeatured ? "lg:col-span-7 lg:row-span-2" : "lg:col-span-4 lg:col-start-9",
                )}
              >
                <blockquote
                  className={cn(
                    "font-display",
                    isFeatured
                      ? "text-[clamp(1.75rem,1.2rem+2.2vw,3rem)] leading-[1.15]"
                      : "text-[1.375rem] leading-snug",
                  )}
                >
                  <p>«{testimonial.quote}»</p>
                </blockquote>
                <figcaption className="text-ink-soft mt-5 text-[0.9375rem]">
                  {testimonial.author}
                  {service ? `, ${service.name.toLowerCase()}` : null}
                </figcaption>
              </figure>
            );
          })}
        </div>
      </Container>
    </section>
  );
}
