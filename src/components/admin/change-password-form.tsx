"use client";

import { useActionState } from "react";

import { controlClass } from "@/components/ui/form-field";
import { changePasswordAction } from "@/modules/admin/auth-actions";
import { PASSWORD_MIN_LENGTH } from "@/modules/admin/auth-schemas";

import { FormMessage } from "@/components/ui/form-message";
import { SubmitButton } from "@/components/ui/submit-button";

export function ChangePasswordForm() {
  const [state, action, pending] = useActionState(changePasswordAction, null);

  return (
    <form action={action} className="max-w-md space-y-5">
      <div className="flex flex-col gap-2">
        <label htmlFor="new-password" className="text-[0.9375rem] font-medium">
          Nueva contraseña
        </label>
        <input
          id="new-password"
          name="password"
          type="password"
          autoComplete="new-password"
          minLength={PASSWORD_MIN_LENGTH}
          required
          aria-describedby="new-password-hint"
          className={controlClass(false)}
        />
        <p id="new-password-hint" className="text-ink-soft text-sm">
          Al menos {PASSWORD_MIN_LENGTH} caracteres. Mejor una frase larga que una palabra con
          símbolos.
        </p>
      </div>
      <div className="flex flex-col gap-2">
        <label htmlFor="confirm-password" className="text-[0.9375rem] font-medium">
          Repite la contraseña
        </label>
        <input
          id="confirm-password"
          name="confirmation"
          type="password"
          autoComplete="new-password"
          required
          className={controlClass(false)}
        />
      </div>
      {state ? <FormMessage ok={state.ok} message={state.message} /> : null}
      <SubmitButton pending={pending}>Cambiar contraseña</SubmitButton>
    </form>
  );
}
