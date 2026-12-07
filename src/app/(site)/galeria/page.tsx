import { GalleryBrowser } from "@/components/gallery/gallery-browser";
import { Container } from "@/components/layout/container";
import { PageHeader } from "@/components/layout/page-header";
import { routes } from "@/config/routes";
import { buildPageMetadata } from "@/lib/seo";
import { getGalleryCategories, getGalleryEntries } from "@/modules/gallery/gallery-repository";

export const metadata = buildPageMetadata({
  title: "Galería",
  description:
    "Peinados, cortes, coloraciones, uñas, tratamientos y transformaciones: el estilo del salón en imágenes.",
  path: routes.gallery.href,
});

export default function GalleryPage() {
  return (
    <>
      <PageHeader title="Galería" breadcrumbs={[{ name: "Galería", path: routes.gallery.href }]}>
        <p>
          Filtra por tipo de trabajo y abre cualquier imagen para verla en grande. Imágenes creadas
          para esta demostración: no son trabajos reales de un salón.
        </p>
      </PageHeader>
      <Container className="pb-24 lg:pb-32">
        <GalleryBrowser entries={getGalleryEntries()} categories={getGalleryCategories()} />
      </Container>
    </>
  );
}
