"use client";

import { openConsentSettings } from "@/modules/consent/use-consent";

/** Botón del pie para cambiar la decisión sobre cookies en cualquier momento. */
export function CookieSettingsButton({ className }: { className?: string }) {
  return (
    <button type="button" onClick={openConsentSettings} className={className}>
      Configurar cookies
    </button>
  );
}
