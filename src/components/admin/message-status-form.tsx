"use client";

import { useActionState } from "react";

import { controlClass } from "@/components/ui/form-field";
import { updateMessageStatusAction } from "@/modules/admin/messages/message-actions";
import {
  CONTACT_STATUS_LABELS,
  CONTACT_STATUSES,
  type ContactStatusValue,
} from "@/modules/admin/messages/message-admin-schemas";

import { FormMessage } from "@/components/ui/form-message";
import { SubmitButton } from "@/components/ui/submit-button";

export function MessageStatusForm({ id, status }: { id: string; status: ContactStatusValue }) {
  const [state, action, pending] = useActionState(updateMessageStatusAction, null);

  return (
    <form action={action} className="flex flex-wrap items-end gap-3">
      <input type="hidden" name="id" value={id} />
      <div className="flex flex-col gap-2">
        <label htmlFor="message-status" className="text-[0.9375rem] font-medium">
          Estado
        </label>
        <select
          id="message-status"
          name="status"
          defaultValue={status}
          className={controlClass(false)}
        >
          {CONTACT_STATUSES.map((value) => (
            <option key={value} value={value}>
              {CONTACT_STATUS_LABELS[value]}
            </option>
          ))}
        </select>
      </div>
      <SubmitButton pending={pending} variant="outline" className="h-12">
        Guardar estado
      </SubmitButton>
      <div className="basis-full" aria-live="polite">
        {state ? <FormMessage ok={state.ok} message={state.message} /> : null}
      </div>
    </form>
  );
}
