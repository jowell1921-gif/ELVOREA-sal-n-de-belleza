import { ButtonLink } from "@/components/ui/button";
import type { RouteEntry } from "@/config/routes";

import { Container } from "./container";

/** Estado de una sección de la demo que todavía se está construyendo. */
export function ComingSoon({ route }: { route: RouteEntry }) {
  return (
    <section aria-labelledby="pending-title" className="py-24 lg:py-36">
      <Container className="grid gap-12 lg:grid-cols-12">
        <div className="lg:col-span-7">
          <p className="border-bronze/50 text-bronze inline-block rounded-full border px-3 py-1 text-sm">
            En preparación
          </p>
          <h1 id="pending-title" className="text-display mt-6">
            {route.label}
          </h1>
          <p className="text-lede text-ink-soft mt-8 max-w-xl">{route.summary}</p>
          <p className="text-ink-soft mt-4 max-w-xl">
            Esta sección de la demostración se está construyendo. Mientras tanto, puedes recorrer la
            página principal.
          </p>
          <ButtonLink href="/" variant="outline" className="mt-10">
            Volver al inicio
          </ButtonLink>
        </div>
        <div
          aria-hidden="true"
          className="border-champagne hidden h-[26rem] rounded-t-full border lg:col-span-4 lg:col-start-9 lg:block"
        />
      </Container>
    </section>
  );
}
