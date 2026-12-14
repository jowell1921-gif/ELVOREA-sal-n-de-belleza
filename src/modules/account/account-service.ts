import "server-only";

import { PRIVACY_POLICY_VERSION } from "@/content/legal";
import { salon } from "@/content/salon";
import { siteUrl } from "@/lib/env";
import { getServerEnv } from "@/lib/server/env";
import { hashIp } from "@/lib/server/hashing";
import { reportError } from "@/lib/server/observability";
import { getMailer } from "@/lib/server/services";
import { adminAppointmentHref } from "@/modules/admin/paths";
import {
  buildCustomerCancelledEmail,
  buildSalonCancellationEmail,
} from "@/modules/booking/booking-email";
import { toBookingSummary } from "@/modules/booking/booking-summary";
import type { ClubBenefit, ClubMembership, ClubProgram } from "@/modules/club/club-repository";
import { getCustomerMembership } from "@/modules/club/server";

import type { AccountAppointment, AccountOverview } from "./account-repository";
import { profileSchema } from "./account-schemas";
import { accountRepository, getCancellationHours } from "./server";

/**
 * Reglas de «Mi cuenta» (E-019), compartidas por las Server Actions de la web y la API /api/v1 de la
 * app (E-021). Reciben siempre el correo de una sesión ya verificada: nunca el de la petición.
 */

export interface AccountClubView {
  program: ClubProgram;
  membership: ClubMembership;
  /** Beneficios aprobados de los niveles alcanzados. */
  benefits: ClubBenefit[];
  /** Beneficios aprobados del siguiente nivel. */
  nextTierBenefits: ClubBenefit[];
}

export interface AccountView extends AccountOverview {
  /** null si el programa no existe o no responde (la cuenta se muestra igualmente). */
  club: AccountClubView | null;
  cancellationHours: number;
}

/** Si una cita todavía se puede anular desde la cuenta (antelación mínima, D3). */
export function canCancel(appointment: AccountAppointment, now: Date, cutoffHours: number) {
  return appointment.startsAt.getTime() - now.getTime() >= cutoffHours * 3_600_000;
}

/** Todo lo que muestra «Mi cuenta». null: el correo verificado todavía no tiene ficha. */
export async function getAccountView(email: string, now: Date): Promise<AccountView | null> {
  const overview = await accountRepository().getOverview(email, now);
  if (!overview) return null;
  const [cancellationHours, club] = await Promise.all([
    getCancellationHours(),
    getCustomerMembership(overview.profile.id, now).catch((error: unknown) => {
      reportError(error, { step: "account.membership" });
      return null;
    }),
  ]);
  if (!club) return { ...overview, club: null, cancellationHours };
  const { program, membership } = club;
  const benefits = program.tiers
    .filter((tier) => membership.visitsInWindow >= tier.minVisits)
    .flatMap((tier) => tier.benefits);
  const nextTierBenefits =
    program.tiers.find((tier) => tier.code === membership.next?.tier.code)?.benefits ?? [];
  return {
    ...overview,
    club: { program, membership, benefits, nextTierBenefits },
    cancellationHours,
  };
}

export type CancelOutcome =
  | { kind: "cancelled"; appointment: AccountAppointment }
  | { kind: "notFound" }
  | { kind: "notActive" }
  | { kind: "tooLate"; cutoffHours: number };

/** Anula una cita propia y avisa por correo al cliente y al salón. */
export async function cancelAccountAppointment(email: string, id: string): Promise<CancelOutcome> {
  const cutoffHours = await getCancellationHours();
  const result = await accountRepository().cancelAppointment({
    email,
    id,
    now: new Date(),
    cutoffHours,
  });
  if (result.kind === "tooLate") return { kind: "tooLate", cutoffHours };
  if (result.kind !== "cancelled") return result;

  const { appointment, profile } = result;
  const summary = toBookingSummary(appointment, salon.timezone);
  const sent = await Promise.allSettled([
    getMailer().send({ to: email, ...buildCustomerCancelledEmail(summary, profile.firstName) }),
    getMailer().send({
      to: getServerEnv().SALON_NOTIFICATION_EMAIL ?? "desarrollo@localhost",
      ...buildSalonCancellationEmail(
        summary,
        profile,
        new URL(adminAppointmentHref(appointment.id), siteUrl).toString(),
      ),
    }),
  ]);
  for (const outcome of sent) {
    if (outcome.status === "rejected") {
      reportError(outcome.reason, { step: "account.cancelEmail", appointmentId: appointment.id });
    }
  }
  return { kind: "cancelled", appointment };
}

export type ProfileOutcome =
  | { kind: "saved" }
  | { kind: "invalid"; issues: { path: string; message: string }[] }
  | { kind: "noProfile" };

/** Nombre, apellidos, teléfono y fecha de nacimiento (opcional, para el detalle de cumpleaños). */
export async function updateAccountProfile(email: string, input: unknown): Promise<ProfileOutcome> {
  const parsed = profileSchema.safeParse(input);
  if (!parsed.success) {
    return {
      kind: "invalid",
      issues: parsed.error.issues.map((issue) => ({
        path: issue.path.join("."),
        message: issue.message,
      })),
    };
  }
  const { birthDate, ...rest } = parsed.data;
  const saved = await accountRepository().updateProfile(email, {
    ...rest,
    birthDate: birthDate ? new Date(`${birthDate}T00:00:00Z`) : null,
  });
  return saved ? { kind: "saved" } : { kind: "noProfile" };
}

/** Adhesión al Beauty Club con su consentimiento (D2). false: el correo aún no tiene ficha. */
export async function joinAccountClub(email: string, ip: string | null): Promise<boolean> {
  return accountRepository().joinClub(email, {
    policyVersion: PRIVACY_POLICY_VERSION,
    ipHash: ip ? hashIp(ip, getServerEnv().IP_HASH_SECRET) : null,
  });
}

export async function leaveAccountClub(email: string): Promise<boolean> {
  return accountRepository().leaveClub(email);
}

/** Supresión RGPD: anula las citas futuras, anonimiza la ficha y cierra TODAS las sesiones. */
export async function deleteAccount(email: string): Promise<void> {
  await accountRepository().deleteAccount(email, new Date());
}
