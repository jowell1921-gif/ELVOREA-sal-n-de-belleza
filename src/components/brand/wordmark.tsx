import Link from "next/link";

import { salon } from "@/content/salon";
import { cn } from "@/lib/utils";

/**
 * Logotipo tipográfico en oro pulido (E-026), como el rótulo del salón en las fotos. Es texto real
 * (no imagen): nítido a cualquier tamaño y legible por lectores de pantalla. Si el propietario
 * genera un logotipo gráfico, se sustituye aquí.
 */
export function Wordmark({ className }: { className?: string }) {
  return (
    <Link
      href="/"
      aria-label={`${salon.name}, ir al inicio`}
      className={cn(
        "font-display wordmark-gold text-[1.625rem] leading-none font-semibold tracking-[0.22em]",
        className,
      )}
    >
      {salon.name}
    </Link>
  );
}
