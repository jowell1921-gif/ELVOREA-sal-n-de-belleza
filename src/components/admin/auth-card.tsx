import type { ReactNode } from "react";

import { salon } from "@/content/salon";

/** Marco común de las pantallas de acceso al panel. */
export function AuthCard({
  title,
  description,
  children,
}: {
  title: string;
  description?: string;
  children: ReactNode;
}) {
  return (
    <main id="contenido" className="grid min-h-dvh place-items-center px-4 py-12">
      <div className="w-full max-w-md">
        <p className="font-display text-center text-[1.375rem] tracking-[0.2em]">{salon.name}</p>
        <div className="border-ink/15 mt-8 rounded-sm border bg-white p-6 sm:p-8">
          <h1 className="font-display text-[2rem] leading-tight">{title}</h1>
          {description ? <p className="text-ink-soft mt-2">{description}</p> : null}
          <div className="mt-6">{children}</div>
        </div>
        <p className="text-ink-soft mt-6 text-center text-sm">
          Panel de demostración: el salón y sus datos son ficticios.
        </p>
      </div>
    </main>
  );
}

/** Mensaje de resultado de un formulario del panel. */
