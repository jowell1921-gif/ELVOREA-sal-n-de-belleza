import type { Metadata } from "next";

import { Container } from "@/components/layout/container";
import { SiteShell } from "@/components/layout/site-shell";
import { ButtonLink } from "@/components/ui/button";
import { routes } from "@/config/routes";

export const metadata: Metadata = {
  title: "Página no encontrada",
  robots: { index: false, follow: true },
};

/** 404 de toda la web: vive fuera de `(site)`, así que añade la estructura pública. */
export default function NotFound() {
  return (
    <SiteShell>
      <section aria-labelledby="not-found-title" className="py-24 lg:py-36">
        <Container>
          <h1 id="not-found-title" className="text-display max-w-3xl">
            Esta página no existe
          </h1>
          <p className="text-lede text-ink-soft mt-8 max-w-xl">
            Puede que el enlace esté mal escrito o que la página se haya movido. Desde el inicio
            llegas a todas las secciones del salón.
          </p>
          <div className="mt-10 flex flex-wrap gap-3">
            <ButtonLink href="/">Ir al inicio</ButtonLink>
            <ButtonLink href={routes.services.href} variant="outline">
              Ver servicios
            </ButtonLink>
          </div>
        </Container>
      </section>
    </SiteShell>
  );
}
