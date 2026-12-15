"use client";

import { CalendarDays } from "lucide-react";
import { usePathname } from "next/navigation";

import { ButtonLink } from "@/components/ui/button";
import { routes } from "@/config/routes";
import { cn } from "@/lib/utils";

import { useHeroActionsVisible } from "./use-hero-actions-visible";

/**
 * Botón de reserva siempre accesible en móvil y tablet (en escritorio ya está en la cabecera
 * fija). Pequeño y en la esquina para no tapar contenido; el pie deja espacio inferior para él.
 * En la propia página de reserva no se muestra: sobra y taparía el calendario. Tampoco mientras se
 * ven los botones del hero de la Home, que ya ofrecen reservar (E-031).
 */
export function FloatingBooking() {
  const pathname = usePathname();
  const heroActionsVisible = useHeroActionsVisible();
  if (pathname === routes.booking.href) return null;
  return (
    <div
      className={cn(
        "fixed right-4 bottom-4 z-30 transition-[opacity,visibility] duration-300 sm:hidden",
        heroActionsVisible && "invisible opacity-0",
      )}
    >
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
