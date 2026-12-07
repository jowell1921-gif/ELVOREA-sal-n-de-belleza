import { serializeJsonLd } from "@/lib/structured-data";

/** Inserta datos estructurados. El contenido sale siempre de `serializeJsonLd` (escapado). */
export function JsonLd({ data }: { data: unknown }) {
  return (
    <script
      type="application/ld+json"
      // Seguro: serializeJsonLd escapa «<», así que el texto no puede cerrar la etiqueta.
      dangerouslySetInnerHTML={{ __html: serializeJsonLd(data) }}
    />
  );
}
