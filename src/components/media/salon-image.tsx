import type { ImageKey } from "@/content/images";
import { resolveImage } from "@/lib/images";

import { ImageView, type ImageViewProps } from "./image-view";

type SalonImageProps = Omit<ImageViewProps, "image"> & { imageKey: ImageKey };

/**
 * Forma habitual de mostrar imágenes del salón: resuelve la clave en el registro central (E-007) y
 * delega en ImageView, que muestra la foto o el marcador de diseño.
 */
export function SalonImage({ imageKey, ...props }: SalonImageProps) {
  return <ImageView image={resolveImage(imageKey)} {...props} />;
}
