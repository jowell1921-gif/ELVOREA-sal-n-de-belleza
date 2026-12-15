import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { z } from "zod";

import { ActionForm } from "@/components/admin/action-form";
import { AppointmentStatusBadge } from "@/components/admin/appointment-status-badge";
import { TextField } from "@/components/admin/fields";
import { formatDateTime } from "@/components/admin/format";
import { formatPrice } from "@/lib/format";
import { getPrisma } from "@/lib/server/db";
import { can } from "@/modules/admin/access";
import { deleteCustomerDataAction } from "@/modules/admin/customers/customer-actions";
import { createCustomerAdminRepository } from "@/modules/admin/customers/customer-admin-repository";
import { requireAdmin } from "@/modules/admin/guard";
import { ADMIN_PATHS, adminAppointmentHref } from "@/modules/admin/paths";
import { getCustomerMembership } from "@/modules/club/server";

export const metadata: Metadata = { title: "Ficha de cliente" };

const PURPOSE_LABELS = {
  CONTACT_REQUEST: "Formulario de contacto",
  BOOKING: "Reserva",
  CLUB_MEMBERSHIP: "Adhesión al Beauty Club",
} as const;

const birthday = new Intl.DateTimeFormat("es-ES", {
  day: "numeric",
  month: "long",
  timeZone: "UTC",
});

/** Ficha de un cliente (Fase 8): datos, citas, visitas, nivel del club y consentimientos. */
export default async function AdminCustomerPage(props: PageProps<"/admin/clientes/[id]">) {
  const admin = await requireAdmin("customers:read");
  const { id } = await props.params;
  if (!z.uuid().safeParse(id).success) notFound();
  const customer = await createCustomerAdminRepository(getPrisma()).get(id);
  if (!customer) notFound();
  const search = await props.searchParams;
  const justDeleted = search.suprimido === "1";

  const back = (
    <Link
      href={ADMIN_PATHS.customers}
      className="text-ink-soft hover:text-bronze text-sm underline underline-offset-4"
    >
      Volver a clientes
    </Link>
  );

  if (customer.anonymizedAt) {
    return (
      <div className="space-y-4">
        {back}
        <h1 className="font-display text-[2.5rem] leading-tight">Cliente eliminado</h1>
        <p role={justDeleted ? "status" : undefined} className="text-ink-soft max-w-2xl">
          Los datos personales se suprimieron el {formatDateTime(customer.anonymizedAt)} (RGPD). Sus{" "}
          {customer.appointments.length} citas se conservan sin datos personales para las
          estadísticas.
        </p>
      </div>
    );
  }

  const now = new Date();
  const completed = customer.appointments.filter((item) => item.status === "COMPLETED");
  const club = customer.clubJoinedAt ? await getCustomerMembership(customer.id, now) : null;

  return (
    <div className="space-y-12">
      <div className="space-y-3">
        {back}
        <h1 className="font-display text-[2.5rem] leading-tight">
          {customer.firstName} {customer.lastName}
        </h1>
      </div>

      <div className="grid gap-10 lg:grid-cols-2">
        <section aria-labelledby="datos-title">
          <h2 id="datos-title" className="text-xl font-semibold">
            Datos
          </h2>
          <dl className="mt-4 grid gap-x-8 gap-y-3 sm:grid-cols-[auto_1fr]">
            <dt className="text-ink-soft">Correo</dt>
            <dd className="break-all">
              <a href={`mailto:${customer.email}`} className="underline underline-offset-4">
                {customer.email}
              </a>
            </dd>
            <dt className="text-ink-soft">Teléfono</dt>
            <dd className="tabular-nums">{customer.phone || "—"}</dd>
            <dt className="text-ink-soft">Cumpleaños</dt>
            <dd>{customer.birthDate ? birthday.format(customer.birthDate) : "No indicado"}</dd>
            <dt className="text-ink-soft">Cliente desde</dt>
            <dd>{formatDateTime(customer.createdAt)}</dd>
          </dl>
        </section>

        <section aria-labelledby="club-title">
          <h2 id="club-title" className="text-xl font-semibold">
            Beauty Club
          </h2>
          <dl className="mt-4 grid gap-x-8 gap-y-3 sm:grid-cols-[auto_1fr]">
            <dt className="text-ink-soft">Visitas completadas</dt>
            <dd className="tabular-nums">{completed.length}</dd>
            <dt className="text-ink-soft">Miembro</dt>
            <dd>
              {customer.clubJoinedAt ? `Desde ${formatDateTime(customer.clubJoinedAt)}` : "No"}
            </dd>
            {club ? (
              <>
                <dt className="text-ink-soft">Nivel</dt>
                <dd>
                  {club.membership.tier?.name ?? "Sin nivel todavía"} (
                  {club.membership.visitsInWindow} visitas en {club.program.windowMonths} meses)
                </dd>
              </>
            ) : null}
          </dl>
        </section>
      </div>

      <section aria-labelledby="citas-title" className="space-y-4">
        <h2 id="citas-title" className="text-xl font-semibold">
          Citas
        </h2>
        {customer.appointments.length === 0 ? (
          <p className="text-ink-soft">Sin citas.</p>
        ) : (
          <ul className="divide-ink/10 border-ink/15 divide-y rounded-lg border bg-white">
            {customer.appointments.map((item) => (
              <li key={item.id} className="flex flex-wrap items-center gap-x-4 gap-y-1 px-5 py-3">
                <Link
                  href={adminAppointmentHref(item.id)}
                  className="hover:text-bronze font-medium underline-offset-4 hover:underline"
                >
                  {formatDateTime(item.startsAt)}
                </Link>
                <span>{item.serviceName}</span>
                <span className="text-ink-soft text-sm">
                  {item.professional.name} · {formatPrice(item.priceCents, item.priceFrom)}
                </span>
                <AppointmentStatusBadge status={item.status} />
              </li>
            ))}
          </ul>
        )}
      </section>

      <section aria-labelledby="consent-title" className="space-y-4">
        <h2 id="consent-title" className="text-xl font-semibold">
          Consentimientos
        </h2>
        {customer.consents.length === 0 ? (
          <p className="text-ink-soft">Sin consentimientos registrados.</p>
        ) : (
          <ul className="space-y-2">
            {customer.consents.map((consent) => (
              <li key={consent.id}>
                {PURPOSE_LABELS[consent.purpose]}{" "}
                <span className="text-ink-soft text-sm">
                  ({formatDateTime(consent.createdAt)}, política {consent.policyVersion})
                </span>
              </li>
            ))}
          </ul>
        )}
      </section>

      {can(admin, "customers:delete") ? (
        <section aria-labelledby="suprimir-title" className="border-ink/15 space-y-4 border-t pt-8">
          <h2 id="suprimir-title" className="text-xl font-semibold">
            Suprimir sus datos (RGPD)
          </h2>
          <p className="text-ink-soft max-w-2xl text-sm">
            Solo cuando el cliente lo pida. Se anulan sus citas futuras, se borran su nombre,
            correo, teléfono, cumpleaños y consentimientos, y se cierran sus sesiones. Las citas
            pasadas se conservan sin datos personales. No se puede deshacer.
          </p>
          <ActionForm
            action={deleteCustomerDataAction.bind(null, customer.id)}
            submitLabel="Suprimir los datos"
            variant="outline"
            confirmMessage={`¿Suprimir los datos de ${customer.firstName} ${customer.lastName}? No se puede deshacer.`}
          >
            <TextField
              id="confirm-email"
              name="confirmEmail"
              type="email"
              label="Escribe su correo para confirmar"
              required
              className="max-w-md"
            />
          </ActionForm>
        </section>
      ) : null}
    </div>
  );
}
