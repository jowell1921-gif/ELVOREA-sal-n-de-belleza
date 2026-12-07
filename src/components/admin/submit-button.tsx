"use client";

import { LoaderCircle } from "lucide-react";
import type { ReactNode } from "react";

import { buttonVariants } from "@/components/ui/button";
import { cn } from "@/lib/utils";

/** Botón de envío con indicador de carga (el estado `pending` lo da `useActionState`). */
export function SubmitButton({
  pending,
  children,
  variant = "primary",
  className,
}: {
  pending: boolean;
  children: ReactNode;
  variant?: "primary" | "outline";
  className?: string;
}) {
  return (
    <button
      type="submit"
      disabled={pending}
      className={cn(buttonVariants({ variant, size: "sm" }), className)}
    >
      {pending ? (
        <LoaderCircle
          aria-hidden="true"
          className="size-4 animate-spin motion-reduce:animate-none"
        />
      ) : null}
      {children}
    </button>
  );
}
