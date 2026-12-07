import type { Metadata } from "next";
import Link from "next/link";

import { AppointmentStatusBadge } from "@/components/admin/appointment-status-badge";
import { formatDateTime } from "@/components/admin/format";
import { buttonVariants } from "@/components/ui/button";
import { controlClass } from "@/components/ui/form-field";
import { salon } from "@/content/salon";
import { getPrisma } from "@/lib/server/db";
import { cn } from "@/lib/utils";
import { createAppointmentAdminRepository } from "@/modules/admin/appointments/appointment-admin-repository";
import {
  parseAppointmentFilters,
  type AppointmentFilters,
} from "@/modules/admin/appointments/appointment-admin-schemas";
import { requireAdmin } from "@/modules/admin/guard";
import { ADMIN_PATHS, adminAppointmentHref } from "@/modules/admin/paths";
import {
  APPOINTMENT_STATUS_LABELS,
  APPOINTMENT_STATUSES,
} from "@/modules/booking/appointment-status";
import { formatLocalDateLong } from "@/modules/booking/booking-format";
import { addDays, minutesToTime, toLocalDate, toLocalMinutes } from "@/modules/booking/zoned-time";

export const metadata: Metadata = { title: "Citas" };

function agendaHref(filters: Partial<AppointmentFilters>): string {
  const params = new URLSearchParams();
  if (filters.date) params.set("fecha", filters.date);
  if (filters.status) params.set("estado", filters.status);
  if (filters.search) params.set("q", filters.search);
  if (filters.page && filters.page > 1) params.set("pagina", String(filters.page));
  const query = params.toString();
  return query ? `${ADMIN_PATHS.appointments}?${query}` : ADMIN_PATHS.appointments;
}

const time = (date: Date) => minutesToTime(toLocalMinutes(date, salon.timezone));

/**
 * Agenda del panel: las citas de un día en orden horario, o la búsqueda de un cliente en todas las
 * fechas. Filtro por estado en ambos casos.
 */
export default async function AdminAppointmentsPage({ searchParams }: PageProps<"/admin/citas">) {
  await requireAdmin("appointments:read");
  const today = toLocalDate(new Date(), salon.timezone);
  const filters = parseAppointmentFilters(await searchParams, today);
  const { items, total, pages } = await createAppointmentAdminRepository(
    getPrisma(),
    salon.timezone,
  ).list(filters);
  const searching = !!filters.search;

  return (
    <div className="space-y-8">
      <h1 className="font-display text-[2.5rem] leading-tight">Citas</h1>

      <div className="flex flex-wrap items-end gap-x-8 gap-y-4">
        <form method="get" className="flex flex-wrap items-end gap-3">
          <div className="flex flex-col gap-2">
            <label htmlFor="agenda-date" className="text-[0.9375rem] font-medium">
              Día
            </label>
            <input
              id="agenda-date"
              type="date"
              name="fecha"
              defaultValue={filters.date}
              className={controlClass(false)}
            />
          </div>
          {filters.status ? <input type="hidden" name="estado" value={filters.status} /> : null}
          <button
            type="submit"
            className={cn(buttonVariants({ variant: "outline", size: "sm" }), "h-12")}
          >
            Ver el día
          </button>
        </form>

        <form method="get" role="search" className="flex flex-wrap items-end gap-3">
          <div className="flex min-w-60 flex-col gap-2">
            <label htmlFor="agenda-search" className="text-[0.9375rem] font-medium">
              Buscar cliente (nombre, correo o teléfono)
            </label>
            <input
              id="agenda-search"
              type="search"
              name="q"
              defaultValue={filters.search}
              className={controlClass(false)}
            />
          </div>
          <button
            type="submit"
            className={cn(buttonVariants({ variant: "outline", size: "sm" }), "h-12")}
          >
            Buscar
          </button>
        </form>
      </div>

      {searching ? (
        <p>
          Resultados de «{filters.search}» en todas las fechas.{" "}
          <Link href={agendaHref({ date: filters.date })} className="underline underline-offset-4">
            Volver a la agenda
          </Link>
        </p>
      ) : (
        <nav aria-label="Cambiar de día" className="flex flex-wrap items-center gap-x-6 gap-y-2">
          <Link
            href={agendaHref({ ...filters, date: addDays(filters.date, -1), page: 1 })}
            className="underline underline-offset-4"
          >
            Día anterior
          </Link>
          <p className="font-display text-[1.5rem] first-letter:uppercase" aria-live="polite">
            {formatLocalDateLong(filters.date)}
          </p>
          <Link
            href={agendaHref({ ...filters, date: addDays(filters.date, 1), page: 1 })}
            className="underline underline-offset-4"
          >
            Día siguiente
          </Link>
          {filters.date !== today ? (
            <Link
              href={agendaHref({ status: filters.status })}
              className="underline underline-offset-4"
            >
              Hoy
            </Link>
          ) : null}
        </nav>
      )}

      <nav aria-label="Filtrar por estado">
        <ul className="flex flex-wrap gap-2">
          {[undefined, ...APPOINTMENT_STATUSES].map((status) => {
            const active = status === filters.status;
            return (
              <li key={status ?? "todas"}>
                <Link
                  href={agendaHref({ ...filters, status, page: 1 })}
                  aria-current={active ? "page" : undefined}
                  className={cn(
                    "inline-flex min-h-10 items-center rounded-full border px-4",
                    active ? "bg-ink text-cream border-ink" : "border-ink/20 hover:border-ink",
                  )}
                >
                  {status ? APPOINTMENT_STATUS_LABELS[status] : "Todas"}
                </Link>
              </li>
            );
          })}
        </ul>
      </nav>

      <p className="text-ink-soft">{total === 1 ? "1 cita" : `${total} citas`}</p>

      {items.length === 0 ? (
        <p className="border-ink/15 rounded-sm border bg-white p-8 text-center">
          {searching
            ? "Ninguna cita coincide con la búsqueda."
            : "No hay citas este día con estos filtros."}
        </p>
      ) : (
        <ul className="divide-ink/10 border-ink/15 divide-y rounded-sm border bg-white">
          {items.map((item) => (
            <li key={item.id}>
              <Link
                href={adminAppointmentHref(item.id)}
                className="hover:bg-cream grid gap-x-6 gap-y-1 px-5 py-4 sm:grid-cols-[7rem_1fr_auto] sm:items-center"
              >
                <span className="font-display text-[1.375rem] tabular-nums">
                  {searching
                    ? formatDateTime(item.startsAt)
                    : `${time(item.startsAt)}–${time(item.endsAt)}`}
                </span>
                <span>
                  <span className="font-medium">
                    {item.customer.firstName} {item.customer.lastName}
                  </span>
                  <span className="text-ink-soft block text-[0.9375rem]">
                    {item.serviceName} · {item.professional.name}
                  </span>
                </span>
                <span>
                  <AppointmentStatusBadge status={item.status} />
                </span>
              </Link>
            </li>
          ))}
        </ul>
      )}

      {pages > 1 ? (
        <nav aria-label="Páginas" className="flex items-center gap-4">
          {filters.page > 1 ? (
            <Link
              href={agendaHref({ ...filters, page: filters.page - 1 })}
              className="underline underline-offset-4"
            >
              Anteriores
            </Link>
          ) : null}
          <span className="text-ink-soft">
            Página {filters.page} de {pages}
          </span>
          {filters.page < pages ? (
            <Link
              href={agendaHref({ ...filters, page: filters.page + 1 })}
              className="underline underline-offset-4"
            >
              Siguientes
            </Link>
          ) : null}
        </nav>
      ) : null}
    </div>
  );
}
