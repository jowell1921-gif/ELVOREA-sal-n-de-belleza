"use client";

import { X } from "lucide-react";
import { useEffect, useRef } from "react";

import { buttonVariants } from "@/components/ui/button";
import { salon } from "@/content/salon";
import { buildDemoNoticeCookie } from "@/modules/demo/demo-notice";
import { cn } from "@/lib/utils";

/**
 * Ventana de aviso de proyecto de demostración (E-033, sustituye a la franja fija de E-002). Quien
 * entra debe saber desde el primer momento que el salón y sus datos son ficticios.
 *
 * - Viene abierta en el HTML estático (`<dialog open>`, no modal): se pinta con la página, sin
 *   esperar al JavaScript, y no bloquea la navegación ni roba el foco.
 * - Se cierra con la X, con «Entendido» o con Escape. Los botones usan `method="dialog"`: cierran
 *   también sin JavaScript.
 * - Al cerrarla, una cookie de sesión la oculta en el resto de la visita (el script del <head>
 *   la esconde antes de pintar). El pie y los formularios siguen avisando siempre.
 * - Diseño: el mismo lenguaje que el sello del hero y el botón «Elvorea IA» (disco crema, aro fino
 *   champagne y monograma en oro).
 */
export function DemoNotice() {
  const dialogRef = useRef<HTMLDialogElement>(null);

  // Escape cierra la ventana (los <dialog> no modales no lo hacen por sí solos).
  useEffect(() => {
    const onKeyDown = (event: KeyboardEvent) => {
      if (event.key === "Escape" && dialogRef.current?.open) dialogRef.current.close();
    };
    document.addEventListener("keydown", onKeyDown);
    return () => document.removeEventListener("keydown", onKeyDown);
  }, []);

  if (!salon.isDemo) return null;

  const rememberClosed = () => {
    document.cookie = buildDemoNoticeCookie(window.location.protocol === "https:");
    document.documentElement.setAttribute("data-demo-notice", "closed");
  };

  return (
    <dialog
      ref={dialogRef}
      open
      data-demo-dialog=""
      aria-labelledby="demo-notice-title"
      aria-describedby="demo-notice-text"
      onClose={rememberClosed}
      className="demo-notice text-ink border-champagne/70 bg-cream fixed inset-x-4 top-28 z-[60] mx-auto w-auto max-w-[22rem] overflow-visible rounded-[1.75rem] border p-0 shadow-[0_30px_70px_-30px_rgb(25_24_23/0.55)] sm:top-32 lg:right-10 lg:left-auto lg:mx-0 lg:w-[22rem] xl:right-16"
    >
      {/* Aro interior, como el del sello. */}
      <span
        aria-hidden="true"
        className="border-champagne/45 pointer-events-none absolute inset-[6px] rounded-[1.4rem] border"
      />
      <DemoSeal />

      <form method="dialog">
        <button
          type="submit"
          className="gold-pill hover:text-ink focus-visible:text-ink absolute top-3 right-3 z-10 inline-flex size-10 items-center justify-center"
        >
          <X aria-hidden="true" className="size-5" strokeWidth={1.5} />
          <span className="sr-only">Cerrar el aviso</span>
        </button>
      </form>

      <div className="relative px-7 pt-14 pb-7 text-center">
        <h2 id="demo-notice-title" className="font-display text-[1.5rem] leading-tight">
          Web de demostración
        </h2>
        <p id="demo-notice-text" className="text-ink-soft mt-3 text-[0.9375rem]">
          {salon.name} no es un salón real: precios, equipo, opiniones y datos de contacto son
          ficticios.
        </p>
        <form method="dialog" className="mt-6">
          <button type="submit" className={cn(buttonVariants({ variant: "outline", size: "sm" }))}>
            Entendido
          </button>
        </form>
      </div>
    </dialog>
  );
}

/** Sello «E» sobre el borde superior, con el texto girando alrededor. */
function DemoSeal() {
  return (
    <div
      aria-hidden="true"
      className="absolute -top-9 left-1/2 size-[4.5rem] -translate-x-1/2 sm:-top-10 sm:size-20"
    >
      <div className="border-champagne/80 bg-cream relative size-full rounded-full border shadow-[0_14px_34px_-14px_rgb(25_24_23/0.5)]">
        <svg viewBox="0 0 200 200" className="motion-spin-slow absolute inset-0 size-full">
          <defs>
            <path id="demo-seal-path" d="M100,100 m-74,0 a74,74 0 1,1 148,0 a74,74 0 1,1 -148,0" />
          </defs>
          <text className="fill-bronze font-sans text-[19px] font-medium">
            <textPath href="#demo-seal-path" textLength="462" lengthAdjust="spacing">
              DEMOSTRACIÓN · ELVOREA ·
            </textPath>
          </text>
        </svg>
        <span className="border-champagne/60 absolute inset-[26%] rounded-full border" />
        <span className="absolute inset-0 flex items-center justify-center">
          <span className="font-display wordmark-gold translate-y-[0.03em] pr-[0.04em] text-[1.6rem] leading-none font-medium italic sm:text-[1.8rem]">
            E
          </span>
        </span>
      </div>
    </div>
  );
}
