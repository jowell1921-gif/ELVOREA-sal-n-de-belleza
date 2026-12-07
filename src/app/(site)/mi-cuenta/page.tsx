import type { Metadata } from "next";
import Link from "next/link";
import type { ReactNode } from "react";

import {
  CancelAppointmentForm,
  DeleteAccountForm,
  JoinClubForm,
  LeaveClubForm,
  ProfileForm,
} from "@/components/account/account-forms";
import { AccountLogin } from "@/components/account/account-login";
import { MembershipCard } from "@/components/account/membership-card";
import { Container } from "@/components/layout/container";
import { PageHeader } from "@/components/layout/page-header";
import { ButtonLink, buttonVariants } from "@/components/ui/button";
import { routes } from "@/config/routes";
import { salon } from "@/content/salon";
import { formatDuration, formatPrice } from "@/lib/format";
import { reportError } from "@/lib/server/observability";
import { signOutAction } from "@/modules/account/account-actions";
import type { AccountAppointment } from "@/modules/account/account-repository";
import { ACCOUNT_PATH } from "@/modules/account/account-schemas";
import { accountRepository, getCancellationHours } from "@/modules/account/server";
import { getAccountEmail } from "@/modules/account/session";
import { formatLocalDateLong } from "@/modules/booking/booking-format";
import { minutesToTime, toLocalDate, toLocalMinutes } from "@/modules/booking/zoned-time";
import { getCustomerMembership } from "@/modules/club/server";

export const metadata: Metadata = {
  title: "Mi cuenta",
  description: "Tus citas, tu nivel del Beauty Club y tus datos.",
  robots: { index: false, follow: false },
};

const BREADCRUMBS = [{ name: "Mi cuenta", path: ACCOUNT_PATH }];

function when(startsAt: Date) {
  const date = formatLocalDateLong(toLocalDate(startsAt, salon.timezone));
  return `${date}, ${minutesToTime(toLocalMinutes(startsAt, salon.timezone))}`;
}

function Section({ id, title, children }: { id: string; title: string; children: ReactNode }) {
  return (
    <section aria-labelledby={`${id}-title`} className="border-sand border-t pt-10">
      <h2 id={`${id}-title`} className="font-display text-subtitle">
        {title}
      </h2>
      <div className="mt-6">{children}</div>
    </section>
  );
}

function AppointmentLine({ appointment }: { appointment: AccountAppointment }) {
  return (
    <div>
      <p className="font-medium">{appointment.serviceName}</p>
      <p className="text-ink-soft text-[0.9375rem]">
        {when(appointment.startsAt)} · {appointment.professionalName} ·{" "}
        {formatDuration(appointment.durationMinutes)} ·{" "}
        {formatPrice(appointment.priceCents, appointment.priceFrom)}
      </p>
    </div>
  );
}

function SignOut() {
  return (
    <form action={signOutAction}>
      <button type="submit" className={buttonVariants({ variant: "outline", size: "sm" })}>
        Cerrar sesión
      </button>
    </form>
  );
}

export default async function AccountPage({ searchParams }: PageProps<"/mi-cuenta">) {
  const email = await getAccountEmail();

  if (!email) {
    const deleted = (await searchParams)["eliminada"] === "1";
    return (
      <>
        <PageHeader title="Mi cuenta" breadcrumbs={BREADCRUMBS}>
          <p>
            Consulta y anula tus citas, sigue tu nivel del Beauty Club y actualiza tus datos. Entra
            con el correo con el que reservas.
          </p>
        </PageHeader>
        <Container className="space-y-8 pb-24 lg:pb-32">
          {deleted ? (
            <p role="status" className="border-sand max-w-xl rounded-sm border p-4">
              Tu cuenta se ha eliminado: hemos anulado tus próximas citas y borrado tus datos
              personales.
            </p>
          ) : null}
          <AccountLogin />
        </Container>
      </>
    );
  }

  const now = new Date();
  const overview = await accountRepository().getOverview(email, now);

  if (!overview) {
    return (
      <>
        <PageHeader title="Mi cuenta" breadcrumbs={BREADCRUMBS}>
          <p>Has entrado como {email}.</p>
        </PageHeader>
        <Container className="space-y-8 pb-24 lg:pb-32">
          <div className="max-w-xl space-y-4">
            <p className="font-display text-subtitle">Todavía no tienes ninguna cita</p>
            <p className="text-ink-soft">
              Tu cuenta se crea con tu primera reserva. Después verás aquí tus citas, tu nivel del
              Beauty Club y tus datos.
            </p>
          </div>
          <div className="flex flex-wrap gap-3">
            <ButtonLink href={routes.booking.href}>Reservar mi primera cita</ButtonLink>
            <SignOut />
          </div>
        </Container>
      </>
    );
  }

  const { profile, upcoming, history } = overview;
  const [cutoffHours, club] = await Promise.all([
    getCancellationHours(),
    getCustomerMembership(profile.id, now).catch((error: unknown) => {
      reportError(error, { step: "account.membership" });
      return null;
    }),
  ]);
  const canCancel = (startsAt: Date) =>
    startsAt.getTime() - now.getTime() >= cutoffHours * 3_600_000;

  const clubTiers = club?.program.tiers ?? [];
  const reachedBenefits = club
    ? clubTiers
        .filter((tier) => club.membership.visitsInWindow >= tier.minVisits)
        .flatMap((tier) => tier.benefits)
    : [];
  const nextBenefits = club?.membership.next
    ? (clubTiers.find((tier) => tier.code === club.membership.next?.tier.code)?.benefits ?? [])
    : [];

  return (
    <>
      <PageHeader title={`Hola, ${profile.firstName}`} breadcrumbs={BREADCRUMBS}>
        <p>Has entrado como {profile.email}.</p>
      </PageHeader>

      <Container className="space-y-16 pb-24 lg:pb-32">
        <section aria-labelledby="club-title" className="space-y-6">
          <h2 id="club-title" className="font-display text-subtitle">
            Beauty Club
          </h2>
          {!club || !club.program.active ? (
            <p className="text-ink-soft max-w-xl">
              El Beauty Club no está disponible en este momento. Tus visitas siguen guardadas.
            </p>
          ) : profile.clubJoinedAt ? (
            <>
              <MembershipCard
                program={club.program}
                membership={club.membership}
                timezone={salon.timezone}
              />
              <div className="grid gap-10 md:grid-cols-2">
                <div>
                  <h3 className="font-medium">Tus beneficios</h3>
                  {reachedBenefits.length > 0 ? (
                    <ul className="mt-4 space-y-4">
                      {reachedBenefits.map((benefit) => (
                        <li key={benefit.id}>
                          <p>{benefit.title}</p>
                          <p className="text-ink-soft text-[0.9375rem]">{benefit.description}</p>
                        </li>
                      ))}
                    </ul>
                  ) : (
                    <p className="text-ink-soft mt-4 text-[0.9375rem]">
                      {club.membership.tier
                        ? "El salón está preparando los beneficios de tu nivel."
                        : "Tus beneficios empiezan con tu primera visita completada."}
                    </p>
                  )}
                </div>
                {club.membership.next && nextBenefits.length > 0 ? (
                  <div>
                    <h3 className="font-medium">Al llegar a {club.membership.next.tier.name}</h3>
                    <ul className="mt-4 space-y-4">
                      {nextBenefits.map((benefit) => (
                        <li key={benefit.id} className="text-ink-soft">
                          <p className="text-ink">{benefit.title}</p>
                          <p className="text-[0.9375rem]">{benefit.description}</p>
                        </li>
                      ))}
                    </ul>
                  </div>
                ) : null}
              </div>
              <p className="text-ink-soft text-sm">
                Solo cuentan las visitas que el salón marca como completadas.{" "}
                <Link
                  href={routes.club.href}
                  className="hover:text-bronze underline underline-offset-4"
                >
                  Cómo funciona el Beauty Club
                </Link>
                .
              </p>
              <LeaveClubForm />
            </>
          ) : (
            <div className="max-w-2xl space-y-5">
              <p>
                Únete y tu nivel subirá con tus visitas:{" "}
                {clubTiers.map((tier) => tier.name).join(", ")}. Sin puntos que canjear ni cuotas.
              </p>
              <JoinClubForm />
            </div>
          )}
        </section>

        <Section id="proximas" title="Próximas citas">
          {upcoming.length === 0 ? (
            <div className="space-y-4">
              <p className="text-ink-soft">No tienes citas pendientes.</p>
              <ButtonLink href={routes.booking.href} size="sm">
                Reservar una cita
              </ButtonLink>
            </div>
          ) : (
            <ul className="divide-sand divide-y">
              {upcoming.map((appointment) => (
                <li
                  key={appointment.id}
                  className="flex flex-col gap-4 py-5 first:pt-0 md:flex-row md:items-start md:justify-between"
                >
                  <div className="space-y-2">
                    <AppointmentLine appointment={appointment} />
                    <p className="text-ink-soft text-sm">
                      {appointment.status === "CONFIRMED"
                        ? "Confirmada por el salón"
                        : "Pendiente de confirmar por el salón"}
                    </p>
                  </div>
                  {canCancel(appointment.startsAt) ? (
                    <CancelAppointmentForm
                      id={appointment.id}
                      label={`la cita de ${appointment.serviceName} del ${when(appointment.startsAt)}`}
                    />
                  ) : (
                    <p className="text-ink-soft max-w-xs text-sm">
                      Faltan menos de {cutoffHours} horas: para anularla, llama o escribe al salón.
                    </p>
                  )}
                </li>
              ))}
            </ul>
          )}
        </Section>

        <Section id="historial" title="Historial de visitas">
          {history.length === 0 ? (
            <p className="text-ink-soft">
              Aquí aparecerán tus visitas cuando el salón las marque como completadas.
            </p>
          ) : (
            <ul className="divide-sand divide-y">
              {history.map((appointment) => (
                <li key={appointment.id} className="py-4 first:pt-0">
                  <AppointmentLine appointment={appointment} />
                </li>
              ))}
            </ul>
          )}
        </Section>

        <Section id="datos" title="Mis datos">
          <ProfileForm
            defaults={{
              firstName: profile.firstName,
              lastName: profile.lastName,
              phone: profile.phone,
              birthDate: profile.birthDate?.toISOString().slice(0, 10) ?? "",
            }}
          />
          <p className="text-ink-soft mt-6 text-sm">
            El correo identifica tu cuenta y no se puede cambiar desde aquí.
          </p>
        </Section>

        <Section id="sesion" title="Sesión y cuenta">
          <div className="space-y-10">
            <SignOut />
            <div className="max-w-xl space-y-4">
              <h3 className="font-medium">Eliminar mi cuenta</h3>
              <p className="text-ink-soft text-[0.9375rem]">
                Anulamos tus próximas citas, borramos tus datos personales y cerramos la sesión. Las
                citas pasadas se conservan sin datos que te identifiquen.
              </p>
              <DeleteAccountForm />
            </div>
          </div>
        </Section>
      </Container>
    </>
  );
}
