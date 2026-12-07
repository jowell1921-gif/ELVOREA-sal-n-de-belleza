import type { ReactNode } from "react";

import { cn } from "@/lib/utils";

type FormFieldProps = {
  id: string;
  label: string;
  error?: string;
  hint?: string;
  optional?: boolean;
  children: ReactNode;
  className?: string;
};

/**
 * Etiqueta, ayuda y error de un campo. El error se anuncia a los lectores de pantalla y se enlaza
 * con el control mediante `aria-describedby` (lo aplica quien usa el campo, con fieldDescribedBy).
 */
export function FormField({
  id,
  label,
  error,
  hint,
  optional,
  children,
  className,
}: FormFieldProps) {
  return (
    <div className={cn("flex flex-col gap-2", className)}>
      <label htmlFor={id} className="text-[0.9375rem] font-medium">
        {label}
        {optional ? <span className="text-ink-soft font-normal"> (opcional)</span> : null}
      </label>
      {children}
      {hint && !error ? (
        <p id={`${id}-hint`} className="text-ink-soft text-sm">
          {hint}
        </p>
      ) : null}
      {error ? (
        <p id={`${id}-error`} role="alert" className="text-error flex items-start gap-1.5 text-sm">
          {error}
        </p>
      ) : null}
    </div>
  );
}

/** Ids de ayuda o error para `aria-describedby`. */
export function fieldDescribedBy(id: string, error?: string, hint?: string): string | undefined {
  if (error) return `${id}-error`;
  if (hint) return `${id}-hint`;
  return undefined;
}

/** Estilo común de los controles (input, select, textarea), con estado de error. */
export const controlClass = (hasError: boolean) =>
  cn(
    "w-full rounded-sm border bg-white px-4 py-3 text-base text-ink transition-[border-color,box-shadow] duration-200 placeholder:text-ink-soft/70 focus-visible:border-ink focus-visible:shadow-[0_0_0_3px_var(--color-sand)] focus-visible:outline-none",
    hasError ? "border-error" : "border-ink/25 hover:border-ink/50",
  );
