import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { z } from "zod";

import { AppointmentStatusBadge } from "@/components/admin/appointment-status-badge";
import { AppointmentStatusForm } from "@/components/admin/appointment-status-form";
import { formatDateTime } from "@/components/admin/format";
import { salon } from "@/content/salon";
import { formatDuration, formatPrice } from "@/lib/format";
import { getPrisma } from "@/lib/server/db";
import { createAppointmentAdminRepository } from "@/modules/admin/appointments/appointment-admin-repository";
import { requireAdmin } from "@/modules/admin/guard";
import { ADMIN_PATHS, adminCustomerHref } from "@/modules/admin/paths";
import {
  allowedTransitions,
  APPOINTMENT_STATUS_LABELS,
} from "@/modules/booking/appointment-status";
import { bookingReference } from "@/modules/booking/booking-api";
import { formatLocalDateLong } from "@/modules/booking/booking-format";
import { minutesToTime, toLocalDate, toLocalMinutes } from "@/modules/booking/zoned-time";
import { getCustomerMembership } from "@/modules/club/server";

export const metadata: Metadata = { title: "Cita" };

export default async function AdminAppointmentPage({ params }: PageProps<"/admin/citas/[id]">) {
  await requireAdmin("appointments:read");
  const { id } = await params;
  if (!z.uuid().safeParse(id).success) notFound();

  const appointment = await createAppointmentAdminRepository(getPrisma(), salon.timezone).get(id);
  if (!appointment) notFound();

  const date = toLocalDate(appointment.startsAt, salon.timezone);
  const start = minutesToTime(toLocalMinutes(appointment.startsAt, salon.timezone));
  const end = minutesToTime(toLocalMinutes(appointment.endsAt, salon.timezone));
  const { customer } = appointment;
  const anonymized = !!customer.anonymizedAt;
  // Nivel del Beauty Club, calculado al momento con sus visitas completadas (E-019).
  const club =
    customer.clubJoinedAt && !anonymized
      ? await getCustomerMembership(customer.id, new Date())
      : null;
  const clubLabel = !customer.clubJoinedAt
    ? "No es miembro"
    : !club
      ? "No disponible"
      : `${club.membership.tier?.name ?? "Sin nivel todavía"} (${club.membership.visitsInWindow} visitas en ${club.program.windowMonths} meses)`;

  return (
    <div className="space-y-10">
      <div>
        <Link
          href={`${ADMIN_PATHS.appointments}?fecha=${date}`}
          className="text-ink-soft hover:text-ink underline-offset-4 hover:underline"
        >
          Volver a la agenda del día
        </Link>
        <h1 className="font-display mt-4 text-[2.5rem] leading-tight">{appointment.serviceName}</h1>
        <div className="mt-3 flex flex-wrap items-center gap-3">
          <AppointmentStatusBadge status={appointment.status} />
          <span className="text-ink-soft first-letter:uppercase">
            {formatLocalDateLong(date)}, {start}–{end}
          </span>
        </div>
      </div>

      <div className="grid gap-10 lg:grid-cols-2">
        <section aria-labelledby="appointment-data-title">
          <h2 id="appointment-data-title" className="text-xl font-semibold">
            Cita
          </h2>
          <dl className="mt-4 grid gap-x-8 gap-y-3 sm:grid-cols-[auto_1fr]">
            <dt className="text-ink-soft">Profesional</dt>
            <dd>{appointment.professional.name}</dd>
            <dt className="text-ink-soft">Duración</dt>
            <dd>
              {formatDuration(appointment.durationMinutes)}
              {appointment.endsAt.getTime() - appointment.startsAt.getTime() >
              appointment.durationMinutes * 60_000
                ? " (más tiempo de preparación)"
                : ""}
            </dd>
            <dt className="text-ink-soft">Precio</dt>
            <dd>
              {formatPrice(appointment.priceCents, appointment.priceFrom)}
              <span className="text-ink-soft block text-sm">
                Precio y duración del momento de la reserva: los cambios en la carta no los alteran.
              </span>
            </dd>
            <dt className="text-ink-soft">Referencia</dt>
            <dd className="tabular-nums">{bookingReference(appointment.id)}</dd>
            <dt className="text-ink-soft">Origen</dt>
            <dd>{appointment.source === "WEB" ? "Web" : "Panel"}</dd>
            <dt className="text-ink-soft">Solicitada</dt>
            <dd>{formatDateTime(appointment.createdAt)}</dd>
          </dl>
          {appointment.notes ? (
            <>
              <h3 className="mt-6 font-sans text-[0.9375rem] font-semibold">
                Observaciones del cliente
              </h3>
              <p className="border-ink/15 mt-2 rounded-sm border bg-white p-4 whitespace-pre-wrap">
                {appointment.notes}
              </p>
            </>
          ) : null}
        </section>

        <section aria-labelledby="appointment-customer-title">
          <h2 id="appointment-customer-title" className="text-xl font-semibold">
            Cliente
          </h2>
          {anonymized ? (
            <p className="text-ink-soft mt-4">Datos suprimidos a petición del cliente (RGPD).</p>
          ) : (
            <dl className="mt-4 grid gap-x-8 gap-y-3 sm:grid-cols-[auto_1fr]">
              <dt className="text-ink-soft">Nombre</dt>
              <dd>
                {customer.firstName} {customer.lastName}
              </dd>
              <dt className="text-ink-soft">Correo</dt>
              <dd>
                <a href={`mailto:${customer.email}`} className="underline underline-offset-4">
                  {customer.email}
                </a>
              </dd>
              <dt className="text-ink-soft">Teléfono</dt>
              <dd className="tabular-nums">{customer.phone}</dd>
              <dt className="text-ink-soft">Beauty Club</dt>
              <dd>{clubLabel}</dd>
              <dt className="text-ink-soft">Ficha</dt>
              <dd>
                <Link
                  href={adminCustomerHref(customer.id)}
                  className="underline underline-offset-4"
                >
                  Abrir la ficha del cliente
                </Link>
              </dd>
              <dt className="text-ink-soft">Historial</dt>
              <dd>
                <Link
                  href={`${ADMIN_PATHS.appointments}?q=${encodeURIComponent(customer.email)}`}
                  className="underline underline-offset-4"
                >
                  Ver todas sus citas
                </Link>
              </dd>
            </dl>
          )}
        </section>
      </div>

      <section aria-labelledby="appointment-status-title">
        <h2 id="appointment-status-title" className="text-xl font-semibold">
          Cambiar el estado
        </h2>
        <div className="mt-4">
          <AppointmentStatusForm
            id={appointment.id}
            transitions={allowedTransitions(appointment.status, appointment.startsAt, new Date())}
          />
        </div>
      </section>

      <section aria-labelledby="appointment-history-title" className="max-w-2xl">
        <h2 id="appointment-history-title" className="text-xl font-semibold">
          Historial
        </h2>
        <ol className="border-sand mt-4 border-l pl-6">
          {appointment.statusChanges.map((change) => (
            <li key={change.id} className="pb-5">
              <p>
                <span className="font-medium">{APPOINTMENT_STATUS_LABELS[change.toStatus]}</span>{" "}
                <span className="text-ink-soft text-[0.9375rem]">
                  · {formatDateTime(change.createdAt)} ·{" "}
                  {change.adminUser?.email ??
                    (change.fromStatus === null ? "Reserva web" : "Sistema")}
                </span>
              </p>
              {change.note ? (
                <p className="text-ink-soft mt-1 text-[0.9375rem]">{change.note}</p>
              ) : null}
            </li>
          ))}
        </ol>
      </section>
    </div>
  );
}
