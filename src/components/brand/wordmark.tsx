import Link from "next/link";

import { salon } from "@/content/salon";
import { cn } from "@/lib/utils";

/**
 * Logotipo tipográfico. Es texto real (no imagen): nítido a cualquier tamaño y legible por
 * lectores de pantalla. Si el propietario genera un logotipo gráfico, se sustituye aquí.
 */
export function Wordmark({ className }: { className?: string }) {
  return (
    <Link
      href="/"
      aria-label={`${salon.name}, ir al inicio`}
      className={cn(
        "font-display text-[1.375rem] leading-none tracking-[0.2em] text-current",
        className,
      )}
    >
      {salon.name}
    </Link>
  );
}
