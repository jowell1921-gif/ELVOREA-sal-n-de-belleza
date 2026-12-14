import Link from "next/link";
import type { ComponentProps } from "react";
import { cva, type VariantProps } from "class-variance-authority";

import { cn } from "@/lib/utils";

/**
 * Botones en forma de píldora: su curva repite la del espejo en arco de la marca.
 * - `primary`: acción principal (reservar).
 * - `outline`: acción secundaria sobre fondos claros.
 * - `light`: acción principal sobre fondos oscuros.
 * Al pasar el ratón (o con el foco del teclado), todas muestran el óvalo dorado del logotipo
 * (`.gold-pill`, E-027) con el texto en negro.
 */
export const buttonVariants = cva(
  "gold-pill hover:text-ink focus-visible:text-ink inline-flex items-center justify-center gap-2 rounded-full font-medium tracking-[0.01em] whitespace-nowrap transition-colors duration-300 ease-out disabled:pointer-events-none disabled:opacity-50",
  {
    variants: {
      variant: {
        primary: "bg-ink text-cream",
        outline: "border border-ink/70 text-ink hover:border-transparent",
        light: "bg-champagne text-ink",
      },
      size: {
        md: "h-12 px-7 text-[0.9375rem]",
        sm: "h-10 px-5 text-sm",
      },
    },
    defaultVariants: { variant: "primary", size: "md" },
  },
);

type ButtonLinkProps = ComponentProps<typeof Link> & VariantProps<typeof buttonVariants>;

export function ButtonLink({ className, variant, size, ...props }: ButtonLinkProps) {
  return <Link className={cn(buttonVariants({ variant, size }), className)} {...props} />;
}
