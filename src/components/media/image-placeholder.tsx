type ImagePlaceholderProps = {
  alt: string;
  file: string;
};

/**
 * Estado vacío diseñado para una imagen pendiente (E-007): superficie de marca con el monograma.
 * No simula una fotografía. En desarrollo muestra qué archivo falta para facilitar la sustitución.
 */
export function ImagePlaceholder({ alt, file }: ImagePlaceholderProps) {
  const isDevelopment = process.env.NODE_ENV === "development";

  return (
    <div
      role="img"
      aria-label={`${alt} (imagen pendiente)`}
      data-image-placeholder={file}
      className="@container absolute inset-0 flex items-center justify-center bg-[radial-gradient(ellipse_at_30%_20%,var(--color-cream)_0%,var(--color-cream-deep)_45%,var(--color-sand)_100%)]"
    >
      <span
        aria-hidden="true"
        className="font-display text-champagne/70 text-[clamp(3rem,18cqw,9rem)] leading-none italic select-none"
      >
        E
      </span>
      {isDevelopment ? (
        <span className="bg-cream/85 text-ink-soft absolute inset-x-3 bottom-3 truncate rounded-sm px-2 py-1 text-center font-mono text-[0.6875rem]">
          public/images/{file}
        </span>
      ) : null}
    </div>
  );
}
