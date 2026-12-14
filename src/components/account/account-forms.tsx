"use client";

import Link from "next/link";
import { useActionState, useState } from "react";

import { buttonVariants } from "@/components/ui/button";
import { controlClass, fieldDescribedBy, FormField } from "@/components/ui/form-field";
import { FormMessage } from "@/components/ui/form-message";
import { SubmitButton } from "@/components/ui/submit-button";
import { routes } from "@/config/routes";
import { cn } from "@/lib/utils";
import {
  cancelAppointmentAction,
  deleteAccountAction,
  joinClubAction,
  leaveClubAction,
  updateProfileAction,
} from "@/modules/account/account-actions";

/** Anular una cita: primero se pide confirmación en la propia tarjeta (sin diálogos del navegador). */
export function CancelAppointmentForm({ id, label }: { id: string; label: string }) {
  const [state, action, pending] = useActionState(cancelAppointmentAction, null);
  const [confirming, setConfirming] = useState(false);

  if (state?.ok) return <FormMessage ok message={state.message} />;

  return (
    <div className="space-y-3">
      {confirming ? (
        <form action={action} className="flex flex-wrap items-center gap-3">
          <input type="hidden" name="id" value={id} />
          <p className="text-[0.9375rem]">¿Anular {label}?</p>
          <SubmitButton pending={pending}>Sí, anular la cita</SubmitButton>
          <button
            type="button"
            onClick={() => setConfirming(false)}
            className={buttonVariants({ variant: "outline", size: "sm" })}
          >
            No, mantenerla
          </button>
        </form>
      ) : (
        <button
          type="button"
          onClick={() => setConfirming(true)}
          className={buttonVariants({ variant: "outline", size: "sm" })}
        >
          Anular la cita
        </button>
      )}
      <div aria-live="polite">
        {state ? <FormMessage ok={state.ok} message={state.message} /> : null}
      </div>
    </div>
  );
}

export function ProfileForm({
  defaults,
}: {
  defaults: { firstName: string; lastName: string; phone: string; birthDate: string };
}) {
  const [state, action, pending] = useActionState(updateProfileAction, null);
  const field = (
    id: keyof typeof defaults,
    label: string,
    props: React.InputHTMLAttributes<HTMLInputElement>,
    hint?: string,
  ) => (
    <FormField id={`perfil-${id}`} label={label} hint={hint} optional={id === "birthDate"}>
      <input
        id={`perfil-${id}`}
        name={id}
        defaultValue={defaults[id]}
        aria-describedby={fieldDescribedBy(`perfil-${id}`, undefined, hint)}
        className={controlClass(false)}
        {...props}
      />
    </FormField>
  );

  return (
    <form action={action} className="grid max-w-2xl gap-6 sm:grid-cols-2">
      {field("firstName", "Nombre", { autoComplete: "given-name", required: true, maxLength: 60 })}
      {field("lastName", "Apellidos", {
        autoComplete: "family-name",
        required: true,
        maxLength: 80,
      })}
      {field("phone", "Teléfono", { type: "tel", autoComplete: "tel", required: true })}
      {field(
        "birthDate",
        "Fecha de nacimiento",
        { type: "date", autoComplete: "bday" },
        "Solo para el detalle de cumpleaños del Beauty Club.",
      )}
      <div className="flex flex-wrap items-center gap-4 sm:col-span-2">
        <SubmitButton pending={pending}>Guardar mis datos</SubmitButton>
        <div aria-live="polite">
          {state ? <FormMessage ok={state.ok} message={state.message} /> : null}
        </div>
      </div>
    </form>
  );
}

export function JoinClubForm() {
  const [state, action, pending] = useActionState(joinClubAction, null);
  return (
    <form action={action} className="space-y-5">
      <div className="flex items-start gap-3">
        <input
          id="club-confirm"
          name="confirm"
          type="checkbox"
          required
          className="accent-ink mt-1 size-5 shrink-0 cursor-pointer"
        />
        <label htmlFor="club-confirm" className="cursor-pointer text-[0.9375rem]">
          Quiero unirme al Beauty Club. El salón contará mis visitas completadas para calcular mi
          nivel, como explica la{" "}
          <Link
            href={routes.privacy.href}
            className="hover:text-bronze underline underline-offset-4"
          >
            política de privacidad
          </Link>
          . Puedo salir cuando quiera.
        </label>
      </div>
      <SubmitButton pending={pending}>Unirme al Beauty Club</SubmitButton>
      <div aria-live="polite">
        {state ? <FormMessage ok={state.ok} message={state.message} /> : null}
      </div>
    </form>
  );
}

export function LeaveClubForm() {
  const [state, action, pending] = useActionState(leaveClubAction, null);
  return (
    <form action={action} className="space-y-3">
      <SubmitButton pending={pending} variant="outline">
        Salir del Beauty Club
      </SubmitButton>
      <div aria-live="polite">
        {state ? <FormMessage ok={state.ok} message={state.message} /> : null}
      </div>
    </form>
  );
}

export function DeleteAccountForm() {
  const [state, action, pending] = useActionState(deleteAccountAction, null);
  return (
    <form action={action} className="space-y-5">
      <div className="flex items-start gap-3">
        <input
          id="delete-confirm"
          name="confirm"
          type="checkbox"
          required
          className="accent-ink mt-1 size-5 shrink-0 cursor-pointer"
        />
        <label htmlFor="delete-confirm" className="cursor-pointer text-[0.9375rem]">
          Entiendo que se anularán mis próximas citas y se borrarán mis datos personales. No se
          puede deshacer.
        </label>
      </div>
      <button
        type="submit"
        disabled={pending}
        className={cn(
          buttonVariants({ variant: "outline", size: "sm" }),
          // Acción destructiva: sin óvalo dorado, se marca en rojo.
          "border-error/60 text-error hover:border-error hover:bg-error before:hidden hover:text-white focus-visible:text-white",
        )}
      >
        Eliminar mi cuenta
      </button>
      <div aria-live="polite">
        {state ? <FormMessage ok={state.ok} message={state.message} /> : null}
      </div>
    </form>
  );
}
