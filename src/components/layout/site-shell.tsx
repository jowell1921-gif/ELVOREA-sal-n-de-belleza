import type { ReactNode } from "react";

import { AdvisorWidget } from "@/components/advisor/advisor-widget";
import { CookieConsent } from "@/components/consent/cookie-consent";

import { DemoNotice } from "./demo-notice";
import { FloatingBooking } from "./floating-booking";
import { ScrollReveal } from "./scroll-reveal";
import { SiteFooter } from "./site-footer";
import { SiteHeader } from "./site-header";
import { SkipLink } from "./skip-link";

/**
 * Estructura de la web pública: ventana de aviso de demo, cabecera, contenido, pie, reserva flotante, Beauty
 * Advisor y banner de cookies. La usan el layout de `(site)` y la página 404 (que vive fuera de ese grupo).
 */
export function SiteShell({ children }: { children: ReactNode }) {
  return (
    <>
      <SkipLink />
      {/* Ventana de demostración y banner de cookies al principio del documento (E-031, E-033): el
          navegador los pinta con la primera parte del HTML y quien usa teclado o lector de
          pantalla los encuentra primero. */}
      <DemoNotice />
      <CookieConsent />
      <SiteHeader />
      <main id="contenido" tabIndex={-1} className="outline-none">
        {children}
      </main>
      <SiteFooter />
      <FloatingBooking />
      <AdvisorWidget />
      <ScrollReveal />
    </>
  );
}
