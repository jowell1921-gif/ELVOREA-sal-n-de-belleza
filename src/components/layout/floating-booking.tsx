"use client";

import { CalendarDays } from "lucide-react";
import { usePathname } from "next/navigation";

import { ButtonLink } from "@/components/ui/button";
import { routes } from "@/config/routes";

/**
 * Botón de reserva siempre accesible en móvil y tablet (en escritorio ya está en la cabecera
 * fija). Pequeño y en la esquina para no tapar contenido; el pie deja espacio inferior para él.
 * En la propia página de reserva no se muestra: sobra y taparía el calendario.
 */
export function FloatingBooking() {
  const pathname = usePathname();
  if (pathname === routes.booking.href) return null;
  return (
    <div className="fixed right-4 bottom-4 z-30 sm:hidden">
      <ButtonLink
        href={routes.booking.href}
        size="sm"
        className="h-12 shadow-[0_10px_30px_-12px_rgba(25,24,23,0.55)]"
      >
        <CalendarDays aria-hidden="true" className="size-4" strokeWidth={1.75} />
        Reservar
      </ButtonLink>
    </div>
  );
}
