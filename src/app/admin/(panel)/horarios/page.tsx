import type { Metadata } from "next";

import { ActionForm } from "@/components/admin/action-form";
import { TextField } from "@/components/admin/fields";
import { WeeklyHoursFields } from "@/components/admin/weekly-hours-fields";
import { salon } from "@/content/salon";
import { getPrisma } from "@/lib/server/db";
import { requireAdmin } from "@/modules/admin/guard";
import { createSettingsAdminRepository } from "@/modules/admin/settings/settings-admin-repository";
import {
  addClosureAction,
  deleteClosureAction,
  updateBusinessHoursAction,
} from "@/modules/admin/settings/settings-actions";
import { toLocalDate } from "@/modules/booking/zoned-time";

export const metadata: Metadata = { title: "Horarios" };

const closureDate = new Intl.DateTimeFormat("es-ES", {
  weekday: "long",
  day: "numeric",
  month: "long",
  year: "numeric",
  timeZone: "UTC",
});

/** Horario comercial y días de cierre (Fase 8). Solo el propietario. */
export default async function AdminSchedulePage() {
  await requireAdmin("schedule:manage");
  const repository = createSettingsAdminRepository(getPrisma(), salon.timezone);
  const today = toLocalDate(new Date(), salon.timezone);
  const [hours, closures] = await Promise.all([
    repository.businessHours(),
    repository.upcomingClosures(today),
  ]);

  return (
    <div className="space-y-14">
      <div className="space-y-3">
        <h1 className="font-display text-[2.5rem] leading-tight">Horarios</h1>
        <p className="text-ink-soft max-w-2xl">
          El horario del salón se publica en la web y limita las reservas. Cada profesional tiene
          además su propio horario dentro de este.
        </p>
      </div>

      <section aria-labelledby="horario-title" className="space-y-6">
        <h2 id="horario-title" className="text-[1.375rem] font-medium">
          Horario comercial
        </h2>
        <p className="text-ink-soft text-sm">
          Usa el segundo tramo para la jornada partida. Deja un día vacío si el salón cierra.
        </p>
        <ActionForm action={updateBusinessHoursAction} submitLabel="Guardar horario">
          <WeeklyHoursFields
            idPrefix="salon-hours"
            ranges={hours.map((row) => ({
              weekday: row.weekday,
              startsAt: row.opensAt,
              endsAt: row.closesAt,
            }))}
          />
        </ActionForm>
      </section>

      <section aria-labelledby="cierres-title" className="space-y-6">
        <h2 id="cierres-title" className="text-[1.375rem] font-medium">
          Días de cierre
        </h2>
        <p className="text-ink-soft text-sm">
          Festivos, vacaciones o cualquier día en que el salón no abre. Esos días no se ofrecen al
          reservar.
        </p>
        {closures.length === 0 ? (
          <p className="text-ink-soft text-sm">No hay cierres próximos.</p>
        ) : (
          <ul className="divide-ink/10 border-ink/15 divide-y rounded-lg border bg-white">
            {closures.map((closure) => (
              <li
                key={closure.id}
                className="flex flex-wrap items-center justify-between gap-3 px-5 py-3"
              >
                <span className="first-letter:uppercase">
                  {closureDate.format(closure.date)}
                  {closure.reason ? (
                    <span className="text-ink-soft"> · {closure.reason}</span>
                  ) : null}
                </span>
                <ActionForm
                  action={deleteClosureAction.bind(null, closure.id)}
                  submitLabel="Quitar"
                  variant="outline"
                  className="space-y-0"
                />
              </li>
            ))}
          </ul>
        )}
        <ActionForm action={addClosureAction} submitLabel="Cerrar ese día">
          <div className="grid gap-5 sm:grid-cols-2">
            <TextField id="closure-date" name="date" type="date" label="Fecha" required />
            <TextField
              id="closure-reason"
              name="reason"
              label="Motivo"
              maxLength={120}
              hint="Por ejemplo, Navidad. Solo lo ve el panel."
            />
          </div>
        </ActionForm>
      </section>
    </div>
  );
}
