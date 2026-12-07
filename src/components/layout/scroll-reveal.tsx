"use client";

import { usePathname } from "next/navigation";
import { useEffect } from "react";

/** Retraso entre elementos que entran en pantalla a la vez (efecto escalonado). */
const STAGGER_MS = 90;
/** Duración de la transición más larga (ver globals.css), para retirarla al terminar. */
const REVEAL_MS = 1200;

/**
 * Aparición escalonada al hacer scroll (scroll reveal con desenfoque, como en lowbitkode.com).
 *
 * Los elementos con la clase `reveal` empiezan ocultos y, al entrar en pantalla, reciben `is-in`:
 * suben, se enfocan y aparecen. Los que entran a la vez lo hacen uno tras otro.
 *
 * Mejora progresiva: el CSS solo oculta algo cuando este componente marca `html[data-reveal-ready]`.
 * Sin JavaScript o con «reducir movimiento», todo se ve desde el principio. Al acabar, se añade
 * `reveal-done` para que la transición no interfiera con los efectos hover de cada elemento.
 */
export function ScrollReveal() {
  // Cada página nueva trae elementos nuevos que vigilar.
  const pathname = usePathname();

  useEffect(() => {
    if (window.matchMedia("(prefers-reduced-motion: reduce)").matches) return;
    const root = document.documentElement;
    const timers = new Set<number>();

    const observer = new IntersectionObserver(
      (entries) => {
        let order = 0;
        for (const entry of entries) {
          if (!entry.isIntersecting) continue;
          const element = entry.target as HTMLElement;
          observer.unobserve(element);
          const delay = order * STAGGER_MS;
          order += 1;
          element.style.setProperty("--reveal-delay", `${delay}ms`);
          element.classList.add("is-in");
          const timer = window.setTimeout(() => {
            element.classList.add("reveal-done");
            timers.delete(timer);
          }, delay + REVEAL_MS);
          timers.add(timer);
        }
      },
      // Se activa cuando el elemento asoma un poco por encima del borde inferior.
      { rootMargin: "0px 0px -8% 0px", threshold: 0.12 },
    );

    // Primera carga: lo que ya está en pantalla se pintó antes de que este código se ejecutara.
    // Se deja tal cual para que no desaparezca y vuelva a aparecer (parpadeo).
    const firstLoad = !("revealReady" in root.dataset);
    for (const element of document.querySelectorAll<HTMLElement>(".reveal:not(.is-in)")) {
      if (firstLoad && element.getBoundingClientRect().top < window.innerHeight) {
        element.classList.add("is-in", "reveal-done");
      } else {
        observer.observe(element);
      }
    }
    root.dataset["revealReady"] = "";

    return () => {
      observer.disconnect();
      for (const timer of timers) window.clearTimeout(timer);
    };
  }, [pathname]);

  return null;
}
