import manifest from "@/generated/image-manifest.json";
import { imageRegistry, type ImageEntry, type ImageKey } from "@/content/images";

export type ResolvedImage = ImageEntry & {
  key: ImageKey;
  /** URL pública si el archivo existe; null si todavía no se ha añadido. */
  src: string | null;
};

type Manifest = Record<string, string>;

/** Une el registro (lo esperado) con el manifiesto (lo que existe en disco). */
export function resolveImage(key: ImageKey, available: Manifest = manifest): ResolvedImage {
  const entry = imageRegistry[key];
  return { ...entry, key, src: available[entry.file] ?? null };
}
