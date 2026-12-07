import type { Metadata } from "next";

import { salon } from "@/content/salon";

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
    },
  };
}
