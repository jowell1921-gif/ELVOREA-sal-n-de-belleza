import type { Metadata } from "next";
import Link from "next/link";

import { AppointmentStatusBadge } from "@/components/admin/appointment-status-badge";
import { formatDateTime } from "@/components/admin/format";
import { salon } from "@/content/salon";
import { getPrisma } from "@/lib/server/db";
import { requireAdmin } from "@/modules/admin/guard";
import { createMessageAdminRepository } from "@/modules/admin/messages/message-admin-repository";
import {
  CONTACT_STATUS_LABELS,
  CONTACT_STATUSES,
} from "@/modules/admin/messages/message-admin-schemas";
import { createAppointmentAdminRepository } from "@/modules/admin/appointments/appointment-admin-repository";
import { ADMIN_PATHS, adminAppointmentHref, adminMessageHref } from "@/modules/admin/paths";
import { minutesToTime, toLocalDate, toLocalMinutes } from "@/modules/booking/zoned-time";

export const metadata: Metadata = { title: "Resumen" };

/**
 * Resumen del panel con datos reales de la base de datos: citas de hoy, solicitudes pendientes y
 * mensajes. Las estadísticas llegan en la Fase 8: no se muestran cifras inventadas.
 */
export default async function AdminHomePage({ searchParams }: PageProps<"/admin">) {
  await requireAdmin("messages:read");
  const repository = createMessageAdminRepository(getPrisma());
  const now = new Date();
  const [counts, latest, agenda] = await Promise.all([
    repository.countByStatus(),
    repository.list({ status: "NEW", page: 1 }),
    createAppointmentAdminRepository(getPrisma(), salon.timezone).dashboard(
      toLocalDate(now, salon.timezone),
      now,
    ),
  ]);
  const time = (date: Date) => minutesToTime(toLocalMinutes(date, salon.timezone));
  const { error } = await searchParams;

  return (
    <div className="space-y-12">
      <div>
        <h1 className="font-display text-[2.5rem] leading-tight">Resumen</h1>
        {error === "permission" ? (
          <p role="alert" className="text-error mt-4">
            Tu rol no permite realizar esa acción.
          </p>
        ) : null}
      </div>

      <section aria-labelledby="today-title">
        <div className="flex flex-wrap items-baseline justify-between gap-4">
          <h2 id="today-title" className="text-xl font-semibold">
            Citas de hoy
          </h2>
          <Link
            href={`${ADMIN_PATHS.appointments}?estado=PENDING`}
            className="underline underline-offset-4"
          >
            {agenda.pending === 1
              ? "1 solicitud pendiente de confirmar"
              : `${agenda.pending} solicitudes pendientes de confirmar`}
          </Link>
        </div>
        {agenda.todayItems.length === 0 ? (
          <p className="text-ink-soft mt-4">No hay citas para hoy.</p>
        ) : (
          <ul className="divide-ink/10 border-ink/15 mt-4 divide-y rounded-sm border bg-white">
            {agenda.todayItems.map((item) => (
              <li key={item.id}>
                <Link
                  href={adminAppointmentHref(item.id)}
                  className="hover:bg-cream flex flex-wrap items-center gap-x-6 gap-y-1 px-5 py-4"
                >
                  <span className="font-display text-[1.25rem] tabular-nums">
                    {time(item.startsAt)}
                  </span>
                  <span className="flex-1">
                    {item.customer.firstName} {item.customer.lastName}
                    <span className="text-ink-soft">
                      {" "}
                      · {item.serviceName} · {item.professional.name}
                    </span>
                  </span>
                  <AppointmentStatusBadge status={item.status} />
                </Link>
              </li>
            ))}
          </ul>
        )}
      </section>

      <section aria-labelledby="counts-title">
        <h2 id="counts-title" className="text-xl font-semibold">
          Mensajes de contacto
        </h2>
        <ul className="mt-4 grid gap-3 sm:grid-cols-4">
          {CONTACT_STATUSES.map((status) => (
            <li key={status}>
              <Link
                href={`${ADMIN_PATHS.messages}?estado=${status}`}
                className="border-ink/15 hover:border-ink block rounded-sm border bg-white p-5 transition-colors"
              >
                <span className="block text-3xl tabular-nums">{counts[status]}</span>
                <span className="text-ink-soft">{CONTACT_STATUS_LABELS[status]}</span>
              </Link>
            </li>
          ))}
        </ul>
      </section>

      <section aria-labelledby="latest-title">
        <h2 id="latest-title" className="text-xl font-semibold">
          Mensajes sin leer
        </h2>
        {latest.items.length === 0 ? (
          <p className="text-ink-soft mt-4">No hay mensajes nuevos.</p>
        ) : (
          <ul className="divide-ink/10 border-ink/15 mt-4 divide-y rounded-sm border bg-white">
            {latest.items.slice(0, 5).map((item) => (
              <li key={item.id}>
                <Link href={adminMessageHref(item.id)} className="hover:bg-cream block px-5 py-4">
                  <span className="font-medium">{item.name}</span>{" "}
                  <span className="text-ink-soft text-sm">{formatDateTime(item.createdAt)}</span>
                  <span className="text-ink-soft mt-1 line-clamp-1 block">{item.message}</span>
                </Link>
              </li>
            ))}
          </ul>
        )}
      </section>

      <p className="text-ink-soft max-w-2xl">
        Las estadísticas (servicios más reservados, clientes recurrentes, evolución de visitas)
        llegarán con el panel completo.
      </p>
    </div>
  );
}
