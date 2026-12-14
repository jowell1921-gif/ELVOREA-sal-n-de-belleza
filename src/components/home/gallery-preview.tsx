import Link from "next/link";

import { Container } from "@/components/layout/container";
import { SectionHeading } from "@/components/layout/section-heading";
import { SalonImage } from "@/components/media/salon-image";
import { routes } from "@/config/routes";
import type { ImageKey } from "@/content/images";
import { cn } from "@/lib/utils";

/**
 * Vista previa de la galería en mosaico asimétrico. La galería completa (filtros y vista
 * ampliada) se construye en la Fase 2.
 */
const tiles: { key: ImageKey; className: string; sizes: string }[] = [
  // Una pieza grande (2×2) y cuatro pequeñas: rellena la rejilla sin huecos en móvil (2 columnas)
  // y en escritorio (4 columnas × 2 filas).
  { key: "gallery.01", className: "col-span-2 row-span-2", sizes: "(min-width: 768px) 45vw, 90vw" },
  { key: "gallery.02", className: "", sizes: "(min-width: 768px) 22vw, 45vw" },
  { key: "gallery.03", className: "", sizes: "(min-width: 768px) 22vw, 45vw" },
  { key: "gallery.04", className: "", sizes: "(min-width: 768px) 22vw, 45vw" },
  { key: "gallery.05", className: "", sizes: "(min-width: 768px) 22vw, 45vw" },
];

export function GalleryPreview() {
  return (
    <section aria-labelledby="galeria-title" className="py-24 lg:py-32">
      <Container>
        <div className="flex flex-col gap-6 md:flex-row md:items-end md:justify-between">
          <SectionHeading id="galeria-title" title="Cortes, color y detalles">
            <p>Una muestra del estilo del salón: naturalidad, buen acabado y nada de excesos.</p>
          </SectionHeading>
          <Link
            href={routes.gallery.href}
            className="reveal border-ink gold-pill text-pill hover:text-ink focus-visible:text-ink shrink-0 self-start border-b pb-1 font-medium transition-colors hover:border-transparent md:self-auto"
          >
            Abrir la galería
          </Link>
        </div>

        <div className="mt-14 grid auto-rows-[11rem] grid-cols-2 gap-3 sm:auto-rows-[14rem] md:grid-cols-4 md:gap-4 lg:auto-rows-[16rem]">
          {tiles.map((tile) => (
            <div key={tile.key} className={cn("reveal group h-full", tile.className)}>
              <SalonImage
                imageKey={tile.key}
                sizes={tile.sizes}
                keepAspect={false}
                className="h-full rounded-sm"
                imageClassName="transition-transform duration-700 ease-out group-hover:scale-[1.04]"
              />
            </div>
          ))}
        </div>
      </Container>
    </section>
  );
}
