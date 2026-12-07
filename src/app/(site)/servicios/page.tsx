import Link from "next/link";

import { Container } from "@/components/layout/container";
import { PageHeader } from "@/components/layout/page-header";
import { SalonImage } from "@/components/media/salon-image";
import { routes, serviceCategoryHref } from "@/config/routes";
import { isImageKey } from "@/content/images";
import { formatPrice } from "@/lib/format";
import { buildPageMetadata } from "@/lib/seo";
import { getCatalog } from "@/modules/catalog/catalog-repository";

export const metadata = buildPageMetadata({
  title: "Servicios y precios",
  description:
    "Carta completa de peluquería femenina y masculina, color, barbería, manicura, estética facial y maquillaje, con duración y precio de cada servicio.",
  path: routes.services.href,
});

export default function ServicesPage() {
  const catalog = getCatalog();

  return (
    <>
      <PageHeader
        title="Servicios y precios"
        breadcrumbs={[{ name: "Servicios", path: routes.services.href }]}
      >
        <p>
          Nueve especialidades en un mismo salón. Elige una para ver cada servicio con su duración,
          su precio y quién lo realiza. Precios ficticios de demostración.
        </p>
      </PageHeader>

      <Container className="pb-24 lg:pb-32">
        <ul className="grid gap-x-6 gap-y-14 sm:grid-cols-2 lg:grid-cols-3">
          {catalog.map((category) => {
            const minPrice = Math.min(...category.services.map((service) => service.priceCents));
            return (
              <li key={category.slug} className="reveal group relative">
                {isImageKey(category.imageKey) ? (
                  <SalonImage
                    imageKey={category.imageKey}
                    sizes="(min-width: 1024px) 30vw, (min-width: 640px) 45vw, 90vw"
                    className="rounded-sm"
                    imageClassName="transition-transform duration-700 ease-out group-hover:scale-[1.04]"
                  />
                ) : null}
                <h2 className="text-subtitle mt-6">
                  {/* El enlace cubre toda la ficha (pseudo-elemento) sin anidar elementos interactivos. */}
                  <Link
                    href={serviceCategoryHref(category.slug)}
                    className="group-hover:text-bronze after:absolute after:inset-0"
                  >
                    {category.name}
                  </Link>
                </h2>
                <p className="text-ink-soft mt-2">{category.description}</p>
                <p className="mt-3 text-[0.9375rem]">
                  {category.services.length}{" "}
                  {category.services.length === 1 ? "servicio" : "servicios"},{" "}
                  {formatPrice(minPrice, true)}
                </p>
              </li>
            );
          })}
        </ul>
      </Container>
    </>
  );
}
