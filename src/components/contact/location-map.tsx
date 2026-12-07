"use client";

import { useState } from "react";
import { MapPin } from "lucide-react";

import { buttonVariants } from "@/components/ui/button";
import { buildOsmEmbedUrl } from "@/lib/maps";
import { openConsentSettings, useConsent } from "@/modules/consent/use-consent";

type LocationMapProps = {
  latitude: number;
  longitude: number;
  label: string;
};

/**
 * Mapa con carga diferida por privacidad: OpenStreetMap solo se contacta si la persona lo ha
 * permitido en las cookies («Mapas y contenido externo») o pulsa «Cargar mapa» para esta visita.
 * Hasta entonces se muestra una fachada sin peticiones a terceros.
 */
export function LocationMap({ latitude, longitude, label }: LocationMapProps) {
  const { consent } = useConsent();
  const [loadedOnce, setLoadedOnce] = useState(false);

  const allowed =
    loadedOnce || (consent !== "unknown" && consent !== null && consent.externalMedia);

  return (
    <div className="bg-cream-deep relative aspect-[4/3] w-full overflow-hidden rounded-sm sm:aspect-[16/10]">
      {allowed ? (
        <iframe
          title={`Mapa: ${label}`}
          src={buildOsmEmbedUrl(latitude, longitude)}
          loading="lazy"
          referrerPolicy="no-referrer"
          className="absolute inset-0 size-full border-0"
        />
      ) : (
        <div className="absolute inset-0 flex flex-col items-center justify-center gap-4 p-6 text-center">
          <MapPin aria-hidden="true" className="text-bronze size-8" strokeWidth={1.5} />
          <p className="text-ink-soft max-w-sm text-[0.9375rem]">
            El mapa se carga desde OpenStreetMap, que recibirá tu dirección IP. No se carga sin tu
            permiso.
          </p>
          <div className="flex flex-wrap justify-center gap-2">
            <button
              type="button"
              onClick={() => setLoadedOnce(true)}
              className={buttonVariants({ size: "sm" })}
            >
              Cargar mapa
            </button>
            <button
              type="button"
              onClick={openConsentSettings}
              className={buttonVariants({ variant: "outline", size: "sm" })}
            >
              Configurar cookies
            </button>
          </div>
        </div>
      )}
    </div>
  );
}
