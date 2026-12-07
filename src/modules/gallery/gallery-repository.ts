import { galleryCategories, galleryItems, type GalleryCategorySlug } from "@/content/gallery";
import { isImageKey } from "@/content/images";
import { resolveImage, type ResolvedImage } from "@/lib/images";

export type GalleryEntry = {
  id: string;
  category: GalleryCategorySlug;
  caption: string;
  image: ResolvedImage;
};

/** Galería con las imágenes ya resueltas (las existentes y las pendientes). */
export function getGalleryEntries(): GalleryEntry[] {
  return galleryItems.flatMap((item) =>
    isImageKey(item.imageKey)
      ? [
          {
            id: item.imageKey,
            category: item.category,
            caption: item.caption,
            image: resolveImage(item.imageKey),
          },
        ]
      : [],
  );
}

/** Solo las categorías que tienen alguna imagen (un filtro vacío sería un callejón sin salida). */
export function getGalleryCategories() {
  return galleryCategories.filter((category) =>
    galleryItems.some((item) => item.category === category.slug),
  );
}
