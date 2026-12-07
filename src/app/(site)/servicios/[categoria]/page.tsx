import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";

import { Container } from "@/components/layout/container";
import { PageHeader } from "@/components/layout/page-header";
import { SalonImage } from "@/components/media/salon-image";
import { ServiceList } from "@/components/services/service-list";
import { ButtonLink } from "@/components/ui/button";
import { bookingHref, routes, serviceCategoryHref } from "@/config/routes";
import { isImageKey } from "@/content/images";
import { salon } from "@/content/salon";
import { buildPageMetadata } from "@/lib/seo";
import {
  getCategories,
  getCategoryBySlug,
  getServicesByCategory,
} from "@/modules/catalog/catalog-repository";

/** Una página estática por categoría: URL amigable y contenido propio para el SEO local. */
export const dynamicParams = false;

export function generateStaticParams() {
  return getCategories().map((category) => ({ categoria: category.slug }));
}

export async function generateMetadata(
  props: PageProps<"/servicios/[categoria]">,
): Promise<Metadata> {
  const { categoria } = await props.params;
  const category = getCategoryBySlug(categoria);
  if (!category) return {};
  return buildPageMetadata({
    title: `${category.name} en ${salon.address.city}`,
    description: `${category.description} Consulta duración, precio y profesionales en ${salon.name}.`,
    path: serviceCategoryHref(category.slug),
  });
}

export default async function ServiceCategoryPage(props: PageProps<"/servicios/[categoria]">) {
  const { categoria } = await props.params;
  const category = getCategoryBySlug(categoria);
  if (!category) notFound();

  const services = getServicesByCategory(category.slug);
  const otherCategories = getCategories().filter((other) => other.slug !== category.slug);

  return (
    <>
      <PageHeader
        title={category.name}
        breadcrumbs={[
          { name: "Servicios", path: routes.services.href },
          { name: category.name, path: serviceCategoryHref(category.slug) },
        ]}
      >
        <p>{category.description}</p>
      </PageHeader>

      <Container className="grid gap-14 pb-24 lg:grid-cols-12 lg:gap-10 lg:pb-32">
        <div className="lg:col-span-7">
          <h2 className="sr-only">Servicios de {category.name.toLowerCase()}</h2>
          <ServiceList services={services} />
          <p className="text-ink-soft mt-6 text-sm">
            Precios y duraciones ficticios de demostración. Los precios «desde» dependen del largo y
            del tipo de cabello.
          </p>
          <ButtonLink href={bookingHref()} className="mt-10">
            Reservar cita
          </ButtonLink>
        </div>

        <aside className="lg:col-span-4 lg:col-start-9" aria-label="Más especialidades">
          {isImageKey(category.imageKey) ? (
            <SalonImage
              imageKey={category.imageKey}
              priority
              sizes="(min-width: 1024px) 30vw, 90vw"
              className="arch hidden lg:block"
            />
          ) : null}
          <h2 className="text-bronze mt-10 text-sm font-semibold">Otras especialidades</h2>
          <ul className="mt-4 space-y-2">
            {otherCategories.map((other) => (
              <li key={other.slug}>
                <Link
                  href={serviceCategoryHref(other.slug)}
                  className="font-display hover:text-bronze text-[1.25rem] transition-colors"
                >
                  {other.name}
                </Link>
              </li>
            ))}
          </ul>
        </aside>
      </Container>
    </>
  );
}
