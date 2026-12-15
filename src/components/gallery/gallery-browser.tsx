"use client";

import { useRef, useState } from "react";
import { ChevronLeft, ChevronRight, X } from "lucide-react";

import { ImageView } from "@/components/media/image-view";
import type { GalleryCategorySlug } from "@/content/gallery";
import { cn } from "@/lib/utils";
import type { GalleryEntry } from "@/modules/gallery/gallery-repository";

type GalleryBrowserProps = {
  entries: GalleryEntry[];
  categories: readonly { slug: GalleryCategorySlug; label: string }[];
};

type Filter = GalleryCategorySlug | "all";

/**
 * Galería con filtros por categoría y vista ampliada. La vista ampliada usa <dialog> nativo:
 * foco atrapado y Escape gestionados por el navegador; las flechas del teclado pasan de imagen.
 * Al cerrarla, el foco vuelve a la miniatura que la abrió.
 */
export function GalleryBrowser({ entries, categories }: GalleryBrowserProps) {
  const [filter, setFilter] = useState<Filter>("all");
  const [activeIndex, setActiveIndex] = useState<number | null>(null);
  const dialogRef = useRef<HTMLDialogElement>(null);
  const triggerRefs = useRef(new Map<string, HTMLButtonElement>());

  const visible = filter === "all" ? entries : entries.filter((entry) => entry.category === filter);
  const active = activeIndex === null ? null : visible[activeIndex];
  const labelFor = (slug: GalleryCategorySlug) =>
    categories.find((category) => category.slug === slug)?.label ?? slug;

  const open = (index: number) => {
    setActiveIndex(index);
    dialogRef.current?.showModal();
  };

  const step = (delta: number) => {
    setActiveIndex((current) =>
      current === null ? current : (current + delta + visible.length) % visible.length,
    );
  };

  const handleClose = () => {
    // Devuelve el foco a la miniatura de la imagen que se estaba viendo.
    if (active) triggerRefs.current.get(active.id)?.focus();
    setActiveIndex(null);
  };

  const filters: { value: Filter; label: string }[] = [
    { value: "all", label: "Todo" },
    ...categories.map((category) => ({ value: category.slug, label: category.label })),
  ];

  return (
    <>
      <div role="group" aria-label="Filtrar por categoría" className="flex flex-wrap gap-2">
        {filters.map((option) => {
          const pressed = filter === option.value;
          return (
            <button
              key={option.value}
              type="button"
              aria-pressed={pressed}
              onClick={() => setFilter(option.value)}
              className={cn(
                "gold-pill hover:text-ink focus-visible:text-ink h-10 border px-5 text-[0.9375rem] transition-colors",
                pressed ? "border-ink bg-ink text-cream" : "border-ink/25 hover:border-transparent",
              )}
            >
              {option.label}
            </button>
          );
        })}
      </div>

      <p aria-live="polite" className="text-ink-soft mt-6 text-sm">
        {visible.length} {visible.length === 1 ? "imagen" : "imágenes"}
        {filter === "all" ? "" : ` de ${labelFor(filter).toLowerCase()}`}
      </p>

      <ul className="mt-6 columns-2 gap-3 md:columns-3 md:gap-4 lg:columns-4">
        {visible.map((entry, index) => (
          <li key={entry.id} className="mb-3 break-inside-avoid md:mb-4">
            <button
              type="button"
              ref={(node) => {
                if (node) triggerRefs.current.set(entry.id, node);
                else triggerRefs.current.delete(entry.id);
              }}
              onClick={() => open(index)}
              aria-label={`Ampliar: ${entry.caption}`}
              className="group block w-full overflow-hidden rounded-sm text-left"
            >
              <ImageView
                image={entry.image}
                sizes="(min-width: 1024px) 23vw, (min-width: 768px) 31vw, 47vw"
                // Las dos primeras se ven al llegar (también en móvil): sin carga diferida (E-031).
                priority={index < 2}
                imageClassName="transition-transform duration-700 ease-out group-hover:scale-[1.04]"
              />
            </button>
          </li>
        ))}
      </ul>

      <dialog
        ref={dialogRef}
        aria-label="Imagen ampliada"
        onClose={handleClose}
        onKeyDown={(event) => {
          if (event.key === "ArrowRight") step(1);
          if (event.key === "ArrowLeft") step(-1);
        }}
        onClick={(event) => {
          if (event.target === event.currentTarget) dialogRef.current?.close();
        }}
        className="menu-dialog bg-ink text-cream backdrop:bg-ink/60 m-auto h-dvh max-h-none w-full max-w-none p-0"
      >
        {active ? (
          <div className="theme-dark flex h-full flex-col px-4 py-4 sm:px-8">
            <div className="flex items-center justify-between gap-4">
              <p className="text-cream/70 text-sm" aria-live="polite">
                {(activeIndex ?? 0) + 1} de {visible.length}
              </p>
              <button
                type="button"
                onClick={() => dialogRef.current?.close()}
                className="gold-pill hover:text-ink focus-visible:text-ink inline-flex size-11 items-center justify-center transition-colors"
              >
                <X aria-hidden="true" className="size-6" strokeWidth={1.5} />
                <span className="sr-only">Cerrar</span>
              </button>
            </div>

            <figure className="flex min-h-0 flex-1 flex-col items-center justify-center gap-4 py-4">
              <ImageView
                image={active.image}
                sizes="(min-width: 1024px) 70vw, 95vw"
                keepAspect={false}
                className="h-full max-h-[75dvh] w-full max-w-5xl bg-transparent"
                imageClassName="object-contain"
              />
              <figcaption className="text-center">
                <span className="font-display text-subtitle block">{active.caption}</span>
                <span className="text-cream/70 mt-1 block text-sm">
                  {labelFor(active.category)}
                </span>
              </figcaption>
            </figure>

            {visible.length > 1 ? (
              <div className="flex justify-center gap-3 pb-2">
                <button
                  type="button"
                  onClick={() => step(-1)}
                  className="gold-pill border-cream/30 hover:text-ink focus-visible:text-ink inline-flex size-12 items-center justify-center border transition-colors hover:border-transparent"
                >
                  <ChevronLeft aria-hidden="true" className="size-5" />
                  <span className="sr-only">Imagen anterior</span>
                </button>
                <button
                  type="button"
                  onClick={() => step(1)}
                  className="gold-pill border-cream/30 hover:text-ink focus-visible:text-ink inline-flex size-12 items-center justify-center border transition-colors hover:border-transparent"
                >
                  <ChevronRight aria-hidden="true" className="size-5" />
                  <span className="sr-only">Imagen siguiente</span>
                </button>
              </div>
            ) : null}
          </div>
        ) : null}
      </dialog>
    </>
  );
}
