import manifest from "@/generated/image-manifest.json";
import { imageRegistry, type ImageEntry, type ImageKey } from "@/content/images";

export type ResolvedImage = ImageEntry & {
  key: ImageKey;
  /** URL pública si el archivo existe; null si todavía no se ha añadido. */
  src: string | null;
  /** Dimensiones reales del archivo (pueden no coincidir con la proporción del hueco). */
  source?: { width: number; height: number };
};

type ManifestEntry = string | { src: string; width?: number; height?: number };
type Manifest = Record<string, ManifestEntry>;

/** Une el registro (lo esperado) con el manifiesto (lo que existe en disco). */
export function resolveImage(key: ImageKey, available: Manifest = manifest): ResolvedImage {
  const entry = imageRegistry[key];
  const found = available[entry.file];
  if (!found) return { ...entry, key, src: null };
  if (typeof found === "string") return { ...entry, key, src: found };
  const source =
    found.width && found.height ? { width: found.width, height: found.height } : undefined;
  return { ...entry, key, src: found.src, ...(source ? { source } : {}) };
}

/**
 * Cuánto más ancha se pinta la foto que su hueco al recortarse con `object-cover`: una foto apaisada
 * en un hueco vertical se amplía hasta cubrir el alto. Con 1 (sin datos o sin recorte lateral) el
 * `sizes` del hueco ya es correcto. Se limita a 3 para no pedir archivos desproporcionados.
 */
export function coverScale(image: ResolvedImage): number {
  if (!image.source) return 1;
  const sourceRatio = image.source.width / image.source.height;
  const slotRatio = image.width / image.height;
  return Math.min(3, Math.max(1, sourceRatio / slotRatio));
}

/**
 * Multiplica el ancho de cada tramo de un atributo `sizes` (no las condiciones de los media
 * queries): "(min-width: 1024px) 30vw, 90vw" × 1.5 → "(min-width: 1024px) 45vw, 135vw".
 */
export function scaleSizes(sizes: string, factor: number): string {
  if (factor === 1) return sizes;
  return sizes
    .split(",")
    .map((part) =>
      part.replace(/(\d+(?:\.\d+)?)(vw|px|rem)\s*$/, (_, value: string, unit: string) => {
        const scaled = Number(value) * factor;
        return `${Number.isInteger(scaled) ? scaled : scaled.toFixed(1)}${unit}`;
      }),
    )
    .join(",");
}
