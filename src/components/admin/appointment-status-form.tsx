"use client";

import { useActionState } from "react";

import { buttonVariants } from "@/components/ui/button";
import { controlClass } from "@/components/ui/form-field";
import { cn } from "@/lib/utils";
import { changeAppointmentStatusAction } from "@/modules/admin/appointments/appointment-actions";
import {
  APPOINTMENT_ACTION_LABELS,
  notifiesCustomer,
  type AppointmentStatusValue,
} from "@/modules/booking/appointment-status";

import { FormMessage } from "@/components/ui/form-message";

/**
 * Cambios de estado permitidos para la cita (los calcula el servidor). Cada botón envía su estado;
 * la nota es opcional y queda en el historial.
 */
export function AppointmentStatusForm({
  id,
  transitions,
}: {
  id: string;
  transitions: AppointmentStatusValue[];
}) {
  const [state, action, pending] = useActionState(changeAppointmentStatusAction, null);

  if (transitions.length === 0) {
    return (
      <p className="text-ink-soft">
        Esta cita ya no admite cambios de estado.
        {state ? <FormMessage ok={state.ok} message={state.message} /> : null}
      </p>
    );
  }

  return (
    <form action={action} className="max-w-xl space-y-4">
      <input type="hidden" name="id" value={id} />
      <div className="flex flex-col gap-2">
        <label htmlFor="appointment-note" className="text-[0.9375rem] font-medium">
          Nota interna <span className="text-ink-soft font-normal">(opcional)</span>
        </label>
        <textarea
          id="appointment-note"
          name="note"
          rows={2}
          maxLength={300}
          className={controlClass(false)}
        />
      </div>
      <div className="flex flex-wrap gap-3">
        {transitions.map((status) => (
          <button
            key={status}
            type="submit"
            name="status"
            value={status}
            disabled={pending}
            className={cn(
              buttonVariants({
                variant: status === "CONFIRMED" || status === "COMPLETED" ? "primary" : "outline",
                size: "sm",
              }),
            )}
          >
            {APPOINTMENT_ACTION_LABELS[status]}
          </button>
        ))}
      </div>
      {transitions.some(notifiesCustomer) ? (
        <p className="text-ink-soft text-sm">
          Al confirmar o cancelar, el cliente recibe un correo.
        </p>
      ) : null}
      <div aria-live="polite">
        {state ? <FormMessage ok={state.ok} message={state.message} /> : null}
      </div>
    </form>
  );
}
