"use client";

import { useActionState, type ReactNode } from "react";

import { FormMessage } from "@/components/ui/form-message";
import { SubmitButton } from "@/components/ui/submit-button";
import { cn } from "@/lib/utils";
import type { FormActionState } from "@/modules/admin/auth-schemas";

export type AdminFormAction = (
  state: FormActionState,
  formData: FormData,
) => Promise<FormActionState>;

/**
 * Formulario del panel con una Server Action (Fase 8): muestra el resultado (éxito como estado,
 * error como alerta) y el botón de envío con indicador de carga. Los campos son HTML nativo, así
 * que el formulario funciona también sin JavaScript. La acción vuelve a validar y a comprobar
 * permisos en el servidor.
 */
export function ActionForm({
  action,
  submitLabel,
  children,
  className,
  variant = "primary",
  confirmMessage,
}: {
  action: AdminFormAction;
  submitLabel: string;
  children?: ReactNode;
  className?: string;
  variant?: "primary" | "outline";
  /** Pide confirmación antes de enviar (acciones que no se pueden deshacer). */
  confirmMessage?: string;
}) {
  const [state, formAction, pending] = useActionState(action, null);
  return (
    <form
      action={formAction}
      onSubmit={(event) => {
        if (confirmMessage && !window.confirm(confirmMessage)) event.preventDefault();
      }}
      className={cn("space-y-5", className)}
    >
      {children}
      <div className="flex flex-wrap items-center gap-4">
        <SubmitButton pending={pending} variant={variant}>
          {submitLabel}
        </SubmitButton>
        <div aria-live="polite">
          {state ? <FormMessage ok={state.ok} message={state.message} /> : null}
        </div>
      </div>
    </form>
  );
}
