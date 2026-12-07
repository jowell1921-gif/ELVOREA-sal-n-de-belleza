"use client";

import Script from "next/script";
import { useEffect, useRef, useState } from "react";

/** API mínima de Cloudflare Turnstile que se usa (cargada desde su script oficial). */
interface TurnstileApi {
  render(
    container: HTMLElement,
    options: {
      sitekey: string;
      language: string;
      theme: "light" | "dark" | "auto";
      size?: "flexible" | "normal" | "compact";
      callback: (token: string) => void;
      "expired-callback": () => void;
      "error-callback": () => void;
    },
  ): string;
  reset(widgetId: string): void;
  remove(widgetId: string): void;
}

declare global {
  interface Window {
    turnstile?: TurnstileApi;
  }
}

const SCRIPT_URL = "https://challenges.cloudflare.com/turnstile/v0/api.js?render=explicit";

export interface TurnstileProps {
  siteKey: string;
  /** Recibe el token al superar la verificación, o `null` si caduca o falla. */
  onToken: (token: string | null) => void;
  /** Al cambiar este valor se reinicia el widget (cada token sirve una sola vez). */
  resetSignal: number;
}

/**
 * Verificación anti-bots de Cloudflare Turnstile. Casi siempre verifica sin que la persona haga
 * nada; si duda, muestra una casilla accesible. El token se comprueba SIEMPRE en el servidor.
 * El script de Cloudflare solo se descarga cuando el formulario se acerca a la pantalla.
 */
export function Turnstile({ siteKey, onToken, resetSignal }: TurnstileProps) {
  const container = useRef<HTMLDivElement>(null);
  const widgetId = useRef<string | null>(null);
  const onTokenRef = useRef(onToken);
  const [loaded, setLoaded] = useState(
    () => typeof window !== "undefined" && Boolean(window.turnstile),
  );
  const [near, setNear] = useState(loaded);

  useEffect(() => {
    if (near || !container.current) return;
    const observer = new IntersectionObserver(
      (entries) => {
        if (entries.some((entry) => entry.isIntersecting)) setNear(true);
      },
      { rootMargin: "600px 0px" },
    );
    observer.observe(container.current);
    return () => observer.disconnect();
  }, [near]);

  useEffect(() => {
    onTokenRef.current = onToken;
  }, [onToken]);

  useEffect(() => {
    if (!loaded || !container.current || !window.turnstile) return;
    const api = window.turnstile;
    widgetId.current = api.render(container.current, {
      sitekey: siteKey,
      language: "es",
      theme: "light",
      size: "flexible",
      callback: (token) => onTokenRef.current(token),
      "expired-callback": () => onTokenRef.current(null),
      "error-callback": () => onTokenRef.current(null),
    });
    return () => {
      if (widgetId.current) api.remove(widgetId.current);
      widgetId.current = null;
    };
  }, [loaded, siteKey]);

  useEffect(() => {
    if (resetSignal === 0 || !widgetId.current || !window.turnstile) return;
    window.turnstile.reset(widgetId.current);
    onTokenRef.current(null);
  }, [resetSignal]);

  return (
    <>
      {near ? (
        <Script src={SCRIPT_URL} strategy="afterInteractive" onReady={() => setLoaded(true)} />
      ) : null}
      <div ref={container} className="min-h-[65px]" />
    </>
  );
}
