import type { Metadata } from "next";
import Link from "next/link";

import { ActionForm } from "@/components/admin/action-form";
import { ProfessionalFormFields } from "@/components/admin/professional-form-fields";
import { salon } from "@/content/salon";
import { getPrisma } from "@/lib/server/db";
import { requireAdmin } from "@/modules/admin/guard";
import { adminProfessionalHref } from "@/modules/admin/paths";
import { createProfessionalAction } from "@/modules/admin/team/team-actions";
import { createTeamAdminRepository } from "@/modules/admin/team/team-admin-repository";

export const metadata: Metadata = { title: "Profesionales" };

/** Equipo del salón (Fase 8). Solo el propietario. */
export default async function AdminTeamPage() {
  await requireAdmin("team:manage");
  const repository = createTeamAdminRepository(getPrisma(), salon.timezone);
  const [team, services] = await Promise.all([
    repository.list(new Date()),
    repository.serviceOptions(),
  ]);

  return (
    <div className="space-y-14">
      <div className="space-y-3">
        <h1 className="font-display text-[2.5rem] leading-tight">Profesionales</h1>
        <p className="text-ink-soft max-w-2xl">
          Cada profesional tiene sus servicios, su horario semanal y sus ausencias. Las reservas
          solo ofrecen horas en las que el profesional trabaja y está libre.
        </p>
      </div>

      <section aria-labelledby="equipo-title" className="space-y-4">
        <h2 id="equipo-title" className="text-[1.375rem] font-medium">
          Equipo
        </h2>
        {team.length === 0 ? (
          <p className="text-ink-soft">Todavía no hay profesionales.</p>
        ) : (
          <ul className="divide-ink/10 border-ink/15 divide-y rounded-lg border bg-white">
            {team.map((person) => (
              <li
                key={person.id}
                className="flex flex-wrap items-baseline gap-x-4 gap-y-1 px-5 py-4"
              >
                <Link
                  href={adminProfessionalHref(person.id)}
                  className="hover:text-bronze font-medium underline-offset-4 hover:underline"
                >
                  {person.name}
                </Link>
                <span className="text-ink-soft text-sm">{person.specialty}</span>
                <span className="text-ink-soft text-sm">
                  {person._count.services} servicios · {person._count.appointments} citas próximas
                </span>
                {person.active ? null : <span className="text-error text-sm">Inactivo</span>}
              </li>
            ))}
          </ul>
        )}
      </section>

      <section aria-labelledby="nuevo-title" className="space-y-6">
        <h2 id="nuevo-title" className="text-[1.375rem] font-medium">
          Nuevo profesional
        </h2>
        <p className="text-ink-soft text-sm">
          Empieza con el horario del salón completo; después puedes ajustarlo en su ficha.
        </p>
        <ActionForm action={createProfessionalAction} submitLabel="Crear profesional">
          <ProfessionalFormFields idPrefix="new-professional" services={services} />
        </ActionForm>
      </section>
    </div>
  );
}
