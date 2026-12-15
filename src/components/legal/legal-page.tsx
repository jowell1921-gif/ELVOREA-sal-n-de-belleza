import type { Metadata } from "next";

import { Container } from "@/components/layout/container";
import { PageHeader } from "@/components/layout/page-header";
import { routes, type RouteKey } from "@/config/routes";
import { isLegalEntityComplete, LEGAL_UPDATED } from "@/content/legal";
import { getLegalDocument, type LegalDocumentKey } from "@/content/legal-texts";
import { buildPageMetadata } from "@/lib/seo";
import { getSiteData } from "@/modules/site/server";

import { LegalDocument } from "./legal-document";

const descriptions: Record<LegalDocumentKey, string> = {
  legalNotice: "Datos del titular y condiciones de uso de la web.",
  privacy: "Cómo se tratan los datos personales en esta web y cómo ejercer tus derechos.",
  cookies: "Qué cookies y contenido externo usa la web y cómo configurarlos.",
};

/**
 * Metadatos de una página legal. Mientras falte algún dato del titular, no se indexa (un texto legal
 * incompleto no debe aparecer en buscadores).
 */
export async function legalPageMetadata(key: LegalDocumentKey & RouteKey): Promise<Metadata> {
  const { legal } = await getSiteData();
  return {
    ...buildPageMetadata({
      title: routes[key].label,
      description: descriptions[key],
      path: routes[key].href,
    }),
    ...(isLegalEntityComplete(legal) ? {} : { robots: { index: false, follow: true } }),
  };
}

export async function LegalPage({ documentKey }: { documentKey: LegalDocumentKey & RouteKey }) {
  const route = routes[documentKey];
  const { legal } = await getSiteData();
  return (
    <>
      <PageHeader title={route.label} breadcrumbs={[{ name: route.label, path: route.href }]}>
        <p className="text-base">Última actualización: {LEGAL_UPDATED}.</p>
      </PageHeader>
      <Container className="pb-24 lg:pb-32">
        <article className="max-w-3xl">
          {isLegalEntityComplete(legal) ? null : (
            <p className="border-bronze/40 bg-cream-deep mb-12 rounded-sm border p-4 text-[0.9375rem]">
              Faltan algunos datos del titular, marcados como pendientes. Se completarán antes de
              publicar la web para un negocio real.
            </p>
          )}
          <LegalDocument sections={getLegalDocument(documentKey, legal)} />
        </article>
      </Container>
    </>
  );
}
