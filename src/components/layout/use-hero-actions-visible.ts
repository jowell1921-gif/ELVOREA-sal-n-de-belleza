"use client";

import { usePathname } from "next/navigation";
import { useEffect, useState } from "react";

/** Marca del bloque de botones del hero (Home). */
export const HERO_ACTIONS_ATTRIBUTE = "data-hero-actions";

/**
 * Indica si los botones del hero («Reservar cita», «Ver servicios») están en pantalla (E-031).
 * Mientras lo están, los botones flotantes del móvil (reserva y Beauty Advisor) se ocultan: en
 * pantallas como 390 × 844 caían justo encima. En páginas sin hero devuelve siempre false.
 */
export function useHeroActionsVisible(): boolean {
  const pathname = usePathname();
  // Se guarda la ruta junto al valor: al cambiar de página, el valor anterior deja de contar.
  const [state, setState] = useState({ pathname, visible: false });

  useEffect(() => {
    const target = document.querySelector(`[${HERO_ACTIONS_ATTRIBUTE}]`);
    if (!target) return;
    const observer = new IntersectionObserver(([entry]) =>
      setState({ pathname, visible: entry?.isIntersecting ?? false }),
    );
    observer.observe(target);
    return () => observer.disconnect();
  }, [pathname]);

  return state.pathname === pathname && state.visible;
}
