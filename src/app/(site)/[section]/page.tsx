import type { Metadata } from "next";
import { notFound } from "next/navigation";

import { ComingSoon } from "@/components/layout/coming-soon";
import { findRouteBySegment, getPendingRoutes } from "@/config/routes";

/**
 * Páginas «en preparación» de las secciones que aún no se han construido (ver
 * `src/config/routes.ts`). Cuando una sección se construye, su carpeta propia en `src/app/` tiene
 * prioridad sobre esta ruta dinámica y se marca `ready: true`.
 */
export const dynamicParams = false;

export function generateStaticParams() {
  return getPendingRoutes().map((route) => ({ section: route.href.slice(1) }));
}

export async function generateMetadata(props: PageProps<"/[section]">): Promise<Metadata> {
  const { section } = await props.params;
  const route = findRouteBySegment(section);
  return {
    title: route?.label,
    // Una página provisional no debe aparecer en buscadores.
    robots: { index: false, follow: true },
  };
}

export default async function PendingSectionPage(props: PageProps<"/[section]">) {
  const { section } = await props.params;
  const route = findRouteBySegment(section);
  if (!route || route.ready) notFound();

  return <ComingSoon route={route} />;
}
