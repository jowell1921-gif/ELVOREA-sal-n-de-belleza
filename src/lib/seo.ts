import type { Metadata } from "next";

import { salon } from "@/content/salon";

/**
 * Imagen por defecto al compartir (E-031): recorte 1200 × 630 de la foto del hero
 * (gallery-melena-ondas), con el rótulo del salón al fondo. Las páginas con imagen propia (perfiles
 * del Beauty Challenge) la sustituyen.
 */
export const DEFAULT_OG_IMAGE = {
  url: "/images/branding/og-elvorea.jpg",
  width: 1200,
  height: 630,
  alt: "Clienta con melena larga y ondulada en el salón ELVOREA, con el rótulo dorado y los espejos en arco al fondo",
};

type PageMetadataInput = {
  title: string;
  description: string;
  /** Ruta canónica, empezando por «/». */
  path: `/${string}`;
};

/**
 * Metadatos de una página: título, descripción, URL canónica y Open Graph coherentes. La política de
 * indexación global (E-008) se fija en el layout; aquí solo se sobrescribe si una página no debe
 * indexarse nunca.
 */
export function buildPageMetadata({ title, description, path }: PageMetadataInput): Metadata {
  return {
    title,
    description,
    alternates: { canonical: path },
    openGraph: {
      type: "website",
      locale: "es_ES",
      siteName: salon.name,
      title: `${title} | ${salon.name}`,
      description,
      url: path,
      images: [DEFAULT_OG_IMAGE],
    },
  };
}
