import Image from "next/image";

import { coverScale, scaleSizes, type ResolvedImage } from "@/lib/images";
import { cn } from "@/lib/utils";

import { ImagePlaceholder } from "./image-placeholder";

/** Calidad de las fotografías del salón (permitida en next.config.ts → images.qualities). */
export const PHOTO_QUALITY = 90;

export type ImageViewProps = {
  image: ResolvedImage;
  /** Clases del contenedor: tamaño, forma (p. ej. `arch`) y relación de aspecto. */
  className?: string;
  /** Clases de la imagen interior (animaciones, efectos hover, `object-contain`…). */
  imageClassName?: string;
  /** Atributo `sizes` de next/image: ancho real que ocupa la imagen en cada pantalla. */
  sizes: string;
  /** true solo para la imagen principal visible al cargar (LCP). */
  priority?: boolean;
  /** Si es false, el contenedor no fija la relación de aspecto (la decide el padre). */
  keepAspect?: boolean;
};

/**
 * Muestra una imagen ya resuelta: la fotografía con next/image o, si el archivo aún no existe, el
 * marcador de diseño (E-007). Sirve tanto en Server como en Client Components.
 */
export function ImageView({
  image,
  className,
  imageClassName,
  sizes,
  priority = false,
  keepAspect = true,
}: ImageViewProps) {
  return (
    <div
      className={cn("bg-cream-deep relative overflow-hidden", className)}
      style={keepAspect ? { aspectRatio: `${image.width} / ${image.height}` } : undefined}
    >
      {image.src ? (
        <Image
          src={image.src}
          alt={image.alt}
          fill
          // Si la foto se recorta para cubrir el hueco, se pinta más ancha que él: se pide una
          // versión proporcionalmente mayor para que no se vea blanda (E-023).
          sizes={scaleSizes(sizes, coverScale(image))}
          priority={priority}
          quality={PHOTO_QUALITY}
          className={cn("object-cover", imageClassName)}
          style={image.focus ? { objectPosition: image.focus } : undefined}
        />
      ) : (
        <ImagePlaceholder alt={image.alt} file={image.file} />
      )}
    </div>
  );
}
