"use client";

import { useCallback, useEffect, useSyncExternalStore } from "react";

import { buildConsentCookie, parseConsent, type Consent } from "./consent";

/**
 * Estado del consentimiento en el navegador. Se usa useSyncExternalStore porque la fuente de verdad
 * es una cookie (externa a React): todos los componentes (banner, mapa, ajustes) se actualizan a la
 * vez cuando cambia.
 *
 * - "unknown": renderizado en el servidor o hidratación (aún no se puede leer la cookie).
 * - null: la persona todavía no ha decidido.
 */
export type ConsentStatus = Consent | null | "unknown";

const CHANGE_EVENT = "elvorea:consent-change";
const OPEN_SETTINGS_EVENT = "elvorea:consent-open-settings";

// Caché por contenido: getSnapshot debe devolver la misma referencia si nada ha cambiado.
let cachedCookie: string | null = null;
let cachedConsent: Consent | null = null;

function getSnapshot(): Consent | null {
  const cookie = document.cookie;
  if (cookie !== cachedCookie) {
    cachedCookie = cookie;
    cachedConsent = parseConsent(cookie);
  }
  return cachedConsent;
}

function subscribe(onChange: () => void) {
  window.addEventListener(CHANGE_EVENT, onChange);
  return () => window.removeEventListener(CHANGE_EVENT, onChange);
}

export function useConsent() {
  const consent = useSyncExternalStore<ConsentStatus>(subscribe, getSnapshot, () => "unknown");

  const save = useCallback((next: Consent) => {
    document.cookie = buildConsentCookie(next, window.location.protocol === "https:");
    window.dispatchEvent(new Event(CHANGE_EVENT));
  }, []);

  return { consent, save };
}

/** Abre el panel de configuración desde cualquier parte (p. ej. el enlace del pie). */
export function openConsentSettings() {
  window.dispatchEvent(new Event(OPEN_SETTINGS_EVENT));
}

export function useOpenSettingsListener(onOpen: () => void) {
  useEffect(() => {
    window.addEventListener(OPEN_SETTINGS_EVENT, onOpen);
    return () => window.removeEventListener(OPEN_SETTINGS_EVENT, onOpen);
  }, [onOpen]);
}
