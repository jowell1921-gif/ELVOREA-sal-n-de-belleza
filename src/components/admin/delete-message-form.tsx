"use client";

import { useActionState } from "react";

import { controlClass } from "@/components/ui/form-field";
import { deleteMessageAction } from "@/modules/admin/messages/message-actions";

import { FormMessage } from "@/components/ui/form-message";
import { SubmitButton } from "@/components/ui/submit-button";

/**
 * Supresión definitiva de un mensaje (derecho de supresión, RGPD art. 17). Se confirma escribiendo
 * una palabra en lugar de con un diálogo del navegador: accesible y sin borrados por un clic.
 */
export function DeleteMessageForm({ id }: { id: string }) {
  const [state, action, pending] = useActionState(deleteMessageAction, null);

  return (
    <form action={action} className="space-y-4">
      <input type="hidden" name="id" value={id} />
      <div className="flex max-w-xs flex-col gap-2">
        <label htmlFor="delete-confirmation" className="text-[0.9375rem] font-medium">
          Escribe BORRAR para confirmar
        </label>
        <input
          id="delete-confirmation"
          name="confirmation"
          autoComplete="off"
          required
          className={controlClass(false)}
        />
      </div>
      {state ? <FormMessage ok={state.ok} message={state.message} /> : null}
      <SubmitButton pending={pending} variant="outline">
        Borrar definitivamente
      </SubmitButton>
    </form>
  );
}
