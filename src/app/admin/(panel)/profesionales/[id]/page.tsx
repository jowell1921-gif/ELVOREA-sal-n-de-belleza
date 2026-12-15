import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { z } from "zod";

import { ActionForm } from "@/components/admin/action-form";
import { CheckboxField, TextField } from "@/components/admin/fields";
import { ProfessionalFormFields } from "@/components/admin/professional-form-fields";
import { WeeklyHoursFields } from "@/components/admin/weekly-hours-fields";
import { salon } from "@/content/salon";
import { getPrisma } from "@/lib/server/db";
import { requireAdmin } from "@/modules/admin/guard";
import { ADMIN_PATHS } from "@/modules/admin/paths";
import {
  addTimeOffAction,
  deleteProfessionalAction,
  deleteTimeOffAction,
  updateProfessionalAction,
  updateScheduleAction,
} from "@/modules/admin/team/team-actions";
import { createTeamAdminRepository } from "@/modules/admin/team/team-admin-repository";
import { formatDateTime } from "@/components/admin/format";

export const metadata: Metadata = { title: "Ficha del profesional" };

/** Ficha de un profesional (Fase 8): datos, servicios, horario semanal y ausencias. */
export default async function AdminProfessionalPage(props: PageProps<"/admin/profesionales/[id]">) {
  await requireAdmin("team:manage");
  const { id } = await props.params;
  if (!z.uuid().safeParse(id).success) notFound();
  const repository = createTeamAdminRepository(getPrisma(), salon.timezone);
  const now = new Date();
  const [person, services] = await Promise.all([
    repository.get(id, now),
    repository.serviceOptions(),
  ]);
  if (!person) notFound();

  return (
    <div className="space-y-14">
      <div className="space-y-3">
        <Link
          href={ADMIN_PATHS.team}
          className="text-ink-soft hover:text-bronze text-sm underline underline-offset-4"
        >
          Volver a profesionales
        </Link>
        <h1 className="font-display text-[2.5rem] leading-tight">{person.name}</h1>
        <p className="text-ink-soft">
          {person.specialty}
          {person.active ? "" : " · Inactivo: no recibe reservas nuevas"}
        </p>
      </div>

      <section aria-labelledby="datos-title" className="space-y-6">
        <h2 id="datos-title" className="text-[1.375rem] font-medium">
          Datos y servicios
        </h2>
        <ActionForm
          action={updateProfessionalAction.bind(null, person.id)}
          submitLabel="Guardar datos"
        >
          <ProfessionalFormFields
            idPrefix="professional"
            services={services}
            professional={{ ...person, serviceIds: person.services.map((link) => link.serviceId) }}
          />
        </ActionForm>
      </section>

      <section aria-labelledby="horario-title" className="space-y-6">
        <h2 id="horario-title" className="text-[1.375rem] font-medium">
          Horario semanal
        </h2>
        <p className="text-ink-soft text-sm">
          Solo se ofrecen las horas que coinciden con el horario del salón. Deja un día vacío si no
          trabaja.
        </p>
        <ActionForm
          action={updateScheduleAction.bind(null, person.id)}
          submitLabel="Guardar horario"
        >
          <WeeklyHoursFields idPrefix="schedule" ranges={person.schedules} />
        </ActionForm>
      </section>

      <section aria-labelledby="ausencias-title" className="space-y-6">
        <h2 id="ausencias-title" className="text-[1.375rem] font-medium">
          Ausencias
        </h2>
        {person.timeOff.length === 0 ? (
          <p className="text-ink-soft text-sm">No tiene ausencias próximas.</p>
        ) : (
          <ul className="divide-ink/10 border-ink/15 divide-y rounded-lg border bg-white">
            {person.timeOff.map((item) => (
              <li
                key={item.id}
                className="flex flex-wrap items-center justify-between gap-3 px-5 py-3"
              >
                <span>
                  {formatDateTime(item.startsAt)} – {formatDateTime(item.endsAt)}
                  {item.reason ? <span className="text-ink-soft"> · {item.reason}</span> : null}
                </span>
                <ActionForm
                  action={deleteTimeOffAction.bind(null, person.id, item.id)}
                  submitLabel="Quitar"
                  variant="outline"
                  className="space-y-0"
                />
              </li>
            ))}
          </ul>
        )}
        <ActionForm action={addTimeOffAction.bind(null, person.id)} submitLabel="Añadir ausencia">
          <div className="grid gap-5 sm:grid-cols-2">
            <TextField
              id="off-start-date"
              name="startDate"
              type="date"
              label="Desde el día"
              required
            />
            <TextField
              id="off-end-date"
              name="endDate"
              type="date"
              label="Hasta el día"
              hint="Vacío: un solo día."
            />
          </div>
          <CheckboxField
            id="off-all-day"
            name="allDay"
            label="Días completos"
            defaultChecked
            hint="Desmárcalo para indicar solo unas horas."
          />
          <div className="grid gap-5 sm:grid-cols-3">
            <TextField id="off-start-time" name="startTime" type="time" label="Desde la hora" />
            <TextField id="off-end-time" name="endTime" type="time" label="Hasta la hora" />
            <TextField
              id="off-reason"
              name="reason"
              label="Motivo"
              maxLength={120}
              hint="Solo lo ve el panel."
            />
          </div>
        </ActionForm>
      </section>

      <section aria-labelledby="borrar-title" className="border-ink/15 space-y-3 border-t pt-8">
        <h2 id="borrar-title" className="text-[1.125rem] font-medium">
          Eliminar
        </h2>
        {person._count.appointments > 0 ? (
          <p className="text-ink-soft text-sm">
            Tiene citas, así que no se puede eliminar sin perder el historial. Desmarca «Activo»
            para que deje de recibir reservas.
          </p>
        ) : (
          <ActionForm
            action={deleteProfessionalAction.bind(null, person.id)}
            submitLabel="Eliminar al profesional"
            variant="outline"
            confirmMessage={`¿Eliminar a ${person.name}? No se puede deshacer.`}
          />
        )}
      </section>
    </div>
  );
}
