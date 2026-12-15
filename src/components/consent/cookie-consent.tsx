"use client";

import Link from "next/link";
import { useCallback, useEffect, useRef, useState } from "react";
import { X } from "lucide-react";

import { buttonVariants } from "@/components/ui/button";
import { routes } from "@/config/routes";
import {
  acceptAll,
  createConsent,
  optionalCategories,
  rejectAll,
  type ConsentChoices,
} from "@/modules/consent/consent";
import { useConsent, useOpenSettingsListener } from "@/modules/consent/use-consent";
import { cn } from "@/lib/utils";

/**
 * Banner y panel de configuración de cookies. Criterios de la guía de la AEPD:
 * - «Aceptar», «Rechazar» y «Configurar» en el mismo nivel y con el mismo peso visual.
 * - Nada opcional activado por defecto en la configuración.
 * - Se puede cambiar la decisión en cualquier momento (enlace «Configurar cookies» del pie).
 * No es modal: no bloquea la navegación ni roba el foco.
 */
const choiceButton = buttonVariants({
  variant: "outline",
  size: "sm",
  className: "flex-1 sm:flex-none",
});

export function CookieConsent() {
  const { consent, save } = useConsent();
  const dialogRef = useRef<HTMLDialogElement>(null);
  const [draft, setDraft] = useState<ConsentChoices>({ externalMedia: false });

  const openSettings = useCallback(() => {
    // El panel parte de la decisión actual (o de todo desactivado si aún no hay ninguna).
    setDraft({ externalMedia: consent !== "unknown" && consent !== null && consent.externalMedia });
    dialogRef.current?.showModal();
  }, [consent]);

  useOpenSettingsListener(openSettings);

  const saveDraft = () => {
    save(createConsent(draft));
    dialogRef.current?.close();
  };

  // El banner va en el HTML estático (también mientras se hidrata, «unknown»), para que se pinte con
  // la página y no espere al JavaScript (E-031). Si ya hay una decisión, el script del <head>
  // (CONSENT_DECIDED_SCRIPT) lo oculta antes del primer pintado; tras hidratar manda React.
  const showBanner = consent === null || consent === "unknown";

  // Cookie presente pero inválida (manipulada o de otra versión): el script la dio por decidida;
  // se retira la marca para que el banner vuelva a verse.
  useEffect(() => {
    if (consent === null) document.documentElement.removeAttribute("data-consent");
  }, [consent]);

  return (
    <>
      {showBanner ? (
        <section
          aria-labelledby="cookies-title"
          data-cookie-banner=""
          className="theme-dark bg-ink text-cream fixed inset-x-3 bottom-3 z-50 rounded-lg p-5 shadow-[0_20px_60px_-20px_rgba(25,24,23,0.7)] sm:inset-x-auto sm:right-5 sm:bottom-5 sm:max-w-md sm:p-6"
        >
          <h2 id="cookies-title" className="font-display text-[1.375rem]">
            Cookies y contenido externo
          </h2>
          <p className="text-cream/80 mt-2 text-[0.9375rem]">
            Usamos una cookie técnica para recordar tu elección. Con tu permiso, cargaremos también
            el mapa de OpenStreetMap en la página de contacto.{" "}
            <Link
              href={routes.cookies.href}
              className="decoration-champagne/60 hover:text-champagne underline underline-offset-4"
            >
              Política de cookies
            </Link>
          </p>
          <div className="mt-5 flex flex-wrap gap-2">
            <button
              type="button"
              onClick={() => save(acceptAll())}
              className={cn(choiceButton, "border-cream/60 text-cream")}
            >
              Aceptar
            </button>
            <button
              type="button"
              onClick={() => save(rejectAll())}
              className={cn(choiceButton, "border-cream/60 text-cream")}
            >
              Rechazar
            </button>
            <button
              type="button"
              onClick={openSettings}
              className={cn(choiceButton, "border-cream/60 text-cream")}
            >
              Configurar
            </button>
          </div>
        </section>
      ) : null}

      <dialog
        ref={dialogRef}
        aria-labelledby="cookie-settings-title"
        className="menu-dialog bg-cream text-ink backdrop:bg-ink/50 m-auto w-[calc(100%-1.5rem)] max-w-lg rounded-lg p-0"
      >
        <div className="p-6 sm:p-8">
          <div className="flex items-start justify-between gap-4">
            <h2 id="cookie-settings-title" className="text-subtitle">
              Configurar cookies
            </h2>
            <button
              type="button"
              onClick={() => dialogRef.current?.close()}
              className="gold-pill hover:text-ink -mt-1 -mr-2 inline-flex size-11 shrink-0 items-center justify-center"
            >
              <X aria-hidden="true" className="size-5" strokeWidth={1.5} />
              <span className="sr-only">Cerrar sin guardar</span>
            </button>
          </div>

          <ul className="divide-ink/15 border-ink/15 mt-6 divide-y border-y">
            <li className="flex gap-4 py-5">
              <div className="flex-1">
                <p className="font-medium" id="consent-necessary">
                  Técnicas
                </p>
                <p className="text-ink-soft mt-1 text-[0.9375rem]">
                  Imprescindibles para recordar esta decisión. Siempre activas.
                </p>
              </div>
              <input
                type="checkbox"
                checked
                disabled
                aria-labelledby="consent-necessary"
                className="accent-ink mt-1 size-5"
              />
            </li>
            {optionalCategories.map((category) => (
              <li key={category.key} className="flex gap-4 py-5">
                <label htmlFor={`consent-${category.key}`} className="flex-1 cursor-pointer">
                  <span className="block font-medium">{category.label}</span>
                  <span className="text-ink-soft mt-1 block text-[0.9375rem]">
                    {category.description}
                  </span>
                </label>
                <input
                  id={`consent-${category.key}`}
                  type="checkbox"
                  checked={draft[category.key]}
                  onChange={(event) =>
                    setDraft((current) => ({ ...current, [category.key]: event.target.checked }))
                  }
                  className="accent-ink mt-1 size-5 cursor-pointer"
                />
              </li>
            ))}
          </ul>

          <div className="mt-6 flex flex-wrap gap-2">
            <button type="button" onClick={saveDraft} className={buttonVariants({ size: "sm" })}>
              Guardar selección
            </button>
            <button
              type="button"
              onClick={() => {
                save(acceptAll());
                dialogRef.current?.close();
              }}
              className={buttonVariants({ variant: "outline", size: "sm" })}
            >
              Aceptar todo
            </button>
            <button
              type="button"
              onClick={() => {
                save(rejectAll());
                dialogRef.current?.close();
              }}
              className={buttonVariants({ variant: "outline", size: "sm" })}
            >
              Rechazar todo
            </button>
          </div>
        </div>
      </dialog>
    </>
  );
}
