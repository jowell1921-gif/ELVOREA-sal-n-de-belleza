"use client";

import { useActionState, useState } from "react";

import { buttonVariants } from "@/components/ui/button";
import { controlClass } from "@/components/ui/form-field";
import { FormMessage } from "@/components/ui/form-message";
import { SubmitButton } from "@/components/ui/submit-button";
import type { ClubTierCode } from "@/content/club";
import {
  createBenefitAction,
  deleteBenefitAction,
  updateBenefitAction,
  updateProgramAction,
  updateTiersAction,
} from "@/modules/admin/club/club-actions";
import type { BenefitStatus } from "@/modules/club/club-repository";

const labelClass = "text-[0.9375rem] font-medium";

function Feedback({ state }: { state: { ok: boolean; message?: string } | null }) {
  return (
    <div aria-live="polite">
      {state ? <FormMessage ok={state.ok} message={state.message} /> : null}
    </div>
  );
}

export function ProgramForm({
  windowMonths,
  active,
  cancellationHours,
}: {
  windowMonths: number;
  active: boolean;
  cancellationHours: number;
}) {
  const [state, action, pending] = useActionState(updateProgramAction, null);
  return (
    <form action={action} className="space-y-5">
      <div className="grid gap-5 sm:grid-cols-2">
        <div className="flex flex-col gap-2">
          <label htmlFor="club-window" className={labelClass}>
            Meses en los que cuentan las visitas
          </label>
          <input
            id="club-window"
            name="windowMonths"
            type="number"
            min={1}
            max={60}
            required
            defaultValue={windowMonths}
            className={controlClass(false)}
          />
        </div>
        <div className="flex flex-col gap-2">
          <label htmlFor="club-cancel" className={labelClass}>
            Horas de antelación para anular desde «Mi cuenta»
          </label>
          <input
            id="club-cancel"
            name="cancellationHours"
            type="number"
            min={0}
            max={168}
            required
            defaultValue={cancellationHours}
            className={controlClass(false)}
          />
        </div>
      </div>
      <div className="flex items-start gap-3">
        <input
          id="club-active"
          name="active"
          type="checkbox"
          defaultChecked={active}
          className="accent-ink mt-1 size-5 shrink-0"
        />
        <label htmlFor="club-active" className="text-[0.9375rem]">
          Programa activo (si se desactiva, la web y «Mi cuenta» dejan de mostrar niveles)
        </label>
      </div>
      <SubmitButton pending={pending}>Guardar condiciones</SubmitButton>
      <Feedback state={state} />
    </form>
  );
}

export function TiersForm({
  tiers,
}: {
  tiers: { code: ClubTierCode; name: string; description: string; minVisits: number }[];
}) {
  const [state, action, pending] = useActionState(updateTiersAction, null);
  return (
    <form action={action} className="space-y-6">
      {tiers.map((tier) => {
        const id = (field: string) => `tier-${tier.code}-${field}`;
        return (
          <fieldset
            key={tier.code}
            className="border-ink/15 grid gap-4 rounded-sm border p-5 sm:grid-cols-[1fr_9rem]"
          >
            <legend className="px-1 font-medium">{tier.code}</legend>
            <div className="flex flex-col gap-2">
              <label htmlFor={id("name")} className={labelClass}>
                Nombre
              </label>
              <input
                id={id("name")}
                name={id("name")}
                required
                maxLength={40}
                defaultValue={tier.name}
                className={controlClass(false)}
              />
            </div>
            <div className="flex flex-col gap-2">
              <label htmlFor={id("minVisits")} className={labelClass}>
                Visitas
              </label>
              <input
                id={id("minVisits")}
                name={id("minVisits")}
                type="number"
                min={0}
                max={100}
                required
                defaultValue={tier.minVisits}
                className={controlClass(false)}
              />
            </div>
            <div className="flex flex-col gap-2 sm:col-span-2">
              <label htmlFor={id("description")} className={labelClass}>
                Descripción pública
              </label>
              <textarea
                id={id("description")}
                name={id("description")}
                rows={2}
                required
                maxLength={300}
                defaultValue={tier.description}
                className={controlClass(false)}
              />
            </div>
          </fieldset>
        );
      })}
      <p className="text-ink-soft text-sm">Cada nivel debe pedir más visitas que el anterior.</p>
      <SubmitButton pending={pending}>Guardar niveles</SubmitButton>
      <Feedback state={state} />
    </form>
  );
}

export function BenefitForm({
  benefit,
}: {
  benefit: { id: string; title: string; description: string; status: BenefitStatus };
}) {
  const [state, action, pending] = useActionState(updateBenefitAction, null);
  const [deleteState, deleteAction, deleting] = useActionState(deleteBenefitAction, null);
  const [confirmDelete, setConfirmDelete] = useState(false);
  const id = (field: string) => `benefit-${benefit.id}-${field}`;

  return (
    <div className="space-y-3">
      <form action={action} className="grid gap-4 md:grid-cols-[1fr_1.4fr_10rem]">
        <input type="hidden" name="id" value={benefit.id} />
        <div className="flex flex-col gap-2">
          <label htmlFor={id("title")} className={labelClass}>
            Título
          </label>
          <input
            id={id("title")}
            name="title"
            required
            maxLength={80}
            defaultValue={benefit.title}
            className={controlClass(false)}
          />
        </div>
        <div className="flex flex-col gap-2">
          <label htmlFor={id("description")} className={labelClass}>
            Descripción
          </label>
          <textarea
            id={id("description")}
            name="description"
            rows={2}
            required
            maxLength={300}
            defaultValue={benefit.description}
            className={controlClass(false)}
          />
        </div>
        <div className="flex flex-col gap-2">
          <label htmlFor={id("status")} className={labelClass}>
            Estado
          </label>
          <select
            id={id("status")}
            name="status"
            defaultValue={benefit.status}
            className={controlClass(false)}
          >
            <option value="DRAFT">Borrador</option>
            <option value="APPROVED">Aprobado (público)</option>
          </select>
        </div>
        <div className="flex flex-wrap items-center gap-3 md:col-span-3">
          <SubmitButton pending={pending}>Guardar</SubmitButton>
          {confirmDelete ? null : (
            <button
              type="button"
              onClick={() => setConfirmDelete(true)}
              className={buttonVariants({ variant: "outline", size: "sm" })}
            >
              Eliminar
            </button>
          )}
          <Feedback state={state} />
        </div>
      </form>
      {confirmDelete ? (
        <form action={deleteAction} className="flex flex-wrap items-center gap-3">
          <input type="hidden" name="id" value={benefit.id} />
          <p className="text-[0.9375rem]">¿Eliminar «{benefit.title}»?</p>
          <SubmitButton pending={deleting}>Sí, eliminar</SubmitButton>
          <button
            type="button"
            onClick={() => setConfirmDelete(false)}
            className={buttonVariants({ variant: "outline", size: "sm" })}
          >
            Cancelar
          </button>
        </form>
      ) : null}
      <Feedback state={deleteState} />
    </div>
  );
}

export function NewBenefitForm({
  tierCode,
  tierName,
}: {
  tierCode: ClubTierCode;
  tierName: string;
}) {
  const [state, action, pending] = useActionState(createBenefitAction, null);
  const id = (field: string) => `new-${tierCode}-${field}`;
  return (
    <form action={action} className="grid gap-4 md:grid-cols-[1fr_1.4fr]">
      <input type="hidden" name="tierCode" value={tierCode} />
      <div className="flex flex-col gap-2">
        <label htmlFor={id("title")} className={labelClass}>
          Nuevo beneficio para {tierName}
        </label>
        <input
          id={id("title")}
          name="title"
          required
          maxLength={80}
          className={controlClass(false)}
        />
      </div>
      <div className="flex flex-col gap-2">
        <label htmlFor={id("description")} className={labelClass}>
          Descripción
        </label>
        <textarea
          id={id("description")}
          name="description"
          rows={2}
          required
          maxLength={300}
          className={controlClass(false)}
        />
      </div>
      <div className="flex flex-wrap items-center gap-3 md:col-span-2">
        <SubmitButton pending={pending} variant="outline">
          Añadir en borrador
        </SubmitButton>
        <Feedback state={state} />
      </div>
    </form>
  );
}
