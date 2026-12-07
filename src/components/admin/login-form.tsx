"use client";

import { useActionState } from "react";

import { controlClass } from "@/components/ui/form-field";
import { signInAction } from "@/modules/admin/auth-actions";

import { FormMessage } from "@/components/ui/form-message";
import { SubmitButton } from "@/components/ui/submit-button";

export function LoginForm() {
  const [state, action, pending] = useActionState(signInAction, null);

  return (
    <form action={action} className="space-y-5">
      <div className="flex flex-col gap-2">
        <label htmlFor="admin-email" className="text-[0.9375rem] font-medium">
          Correo electrónico
        </label>
        <input
          id="admin-email"
          name="email"
          type="email"
          autoComplete="username"
          required
          className={controlClass(false)}
        />
      </div>
      <div className="flex flex-col gap-2">
        <label htmlFor="admin-password" className="text-[0.9375rem] font-medium">
          Contraseña
        </label>
        <input
          id="admin-password"
          name="password"
          type="password"
          autoComplete="current-password"
          required
          className={controlClass(false)}
        />
      </div>
      {state ? <FormMessage ok={state.ok} message={state.message} /> : null}
      <SubmitButton pending={pending} className="w-full">
        Entrar
      </SubmitButton>
    </form>
  );
}
