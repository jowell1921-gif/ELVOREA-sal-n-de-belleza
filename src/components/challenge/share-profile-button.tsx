"use client";

import { useState } from "react";
import { Share2 } from "lucide-react";

import { buttonVariants } from "@/components/ui/button";

type ShareProfileButtonProps = {
  /** Ruta del perfil (p. ej. `/beauty-challenge/practico`): solo se comparte el perfil. */
  path: string;
  profileName: string;
  variant?: "primary" | "outline";
};

type Status = "idle" | "copied" | "failed";

/**
 * Comparte el perfil con el menú nativo del dispositivo (móvil) o copia el enlace (escritorio).
 * Nunca comparte las respuestas: solo la página pública del perfil.
 */
export function ShareProfileButton({
  path,
  profileName,
  variant = "outline",
}: ShareProfileButtonProps) {
  const [status, setStatus] = useState<Status>("idle");
  const [url, setUrl] = useState("");

  async function share() {
    const url = new URL(path, window.location.origin).toString();
    setUrl(url);
    const text = `Mi resultado en el Beauty Challenge de ELVOREA: ${profileName}.`;
    if (typeof navigator.share === "function") {
      try {
        await navigator.share({ title: "Beauty Challenge", text, url });
        return;
      } catch (error) {
        // Cancelar el menú nativo no es un error; cualquier otro fallo pasa a copiar el enlace.
        if (error instanceof DOMException && error.name === "AbortError") return;
      }
    }
    try {
      await navigator.clipboard.writeText(url);
      setStatus("copied");
    } catch {
      setStatus("failed");
    }
  }

  return (
    <div className="flex flex-col items-start gap-2">
      <button type="button" onClick={share} className={buttonVariants({ variant })}>
        <Share2 aria-hidden="true" className="size-4" />
        Compartir resultado
      </button>
      <p role="status" className="text-ink-soft min-h-6 text-sm">
        {status === "copied" ? "Enlace copiado. Pégalo donde quieras compartirlo." : null}
        {status === "failed" ? `No se ha podido copiar. El enlace es ${url}` : null}
      </p>
    </div>
  );
}
