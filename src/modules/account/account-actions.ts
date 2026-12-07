"use server";

import { revalidatePath } from "next/cache";
import { headers } from "next/headers";
import { redirect } from "next/navigation";

import { PRIVACY_POLICY_VERSION } from "@/content/legal";
import { salon } from "@/content/salon";
import { siteUrl } from "@/lib/env";
import { getServerEnv } from "@/lib/server/env";
import { hashIp } from "@/lib/server/hashing";
import { reportError } from "@/lib/server/observability";
import { getClientIp } from "@/lib/server/request";
import { getMailer } from "@/lib/server/services";
import type { FormActionState } from "@/modules/admin/auth-schemas";
import { adminAppointmentHref } from "@/modules/admin/paths";
import {
  buildCustomerCancelledEmail,
  buildSalonCancellationEmail,
} from "@/modules/booking/booking-email";
import { toBookingSummary } from "@/modules/booking/booking-summary";

import {
  ACCOUNT_PATH,
  appointmentIdSchema,
  confirmationSchema,
  profileSchema,
} from "./account-schemas";
import { accountRepository, getCancellationHours } from "./server";
import { endAccountSession, getAccountEmail } from "./session";

/**
 * Acciones del área «Mi cuenta» (E-019). Cada una comprueba en el servidor la sesión del cliente:
 * el correo nunca llega del formulario, sale de la sesión verificada. Next.js rechaza las acciones
 * enviadas desde otras webs (comprueba el origen).
 */

const SESSION_EXPIRED: FormActionState = {
  ok: false,
  message: "Tu sesión ha caducado. Vuelve a entrar con tu correo.",
};

const repository = accountRepository;

export async function cancelAppointmentAction(
  _prev: FormActionState,
  formData: FormData,
): Promise<FormActionState> {
  const email = await getAccountEmail();
  if (!email) return SESSION_EXPIRED;
  const parsed = appointmentIdSchema.safeParse({ id: formData.get("id") });
  if (!parsed.success) return { ok: false, message: "La solicitud no es válida." };

  const cutoffHours = await getCancellationHours();
  const result = await repository().cancelAppointment({
    email,
    id: parsed.data.id,
    now: new Date(),
    cutoffHours,
  });

  if (result.kind === "notFound") return { ok: false, message: "No encontramos esa cita." };
  if (result.kind === "notActive") {
    return { ok: false, message: "Esta cita ya no se puede anular. Recarga la página." };
  }
  if (result.kind === "tooLate") {
    return {
      ok: false,
      message: `Solo se puede anular desde aquí hasta ${cutoffHours} horas antes. Llama o escribe al salón.`,
    };
  }

  const { appointment, profile } = result;
  const summary = toBookingSummary(appointment, salon.timezone);
  const env = getServerEnv();
  const sent = await Promise.allSettled([
    getMailer().send({ to: email, ...buildCustomerCancelledEmail(summary, profile.firstName) }),
    getMailer().send({
      to: env.SALON_NOTIFICATION_EMAIL ?? "desarrollo@localhost",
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

  revalidatePath(ACCOUNT_PATH);
  return { ok: true, message: "Cita anulada. Te hemos enviado la confirmación por correo." };
}

export async function updateProfileAction(
  _prev: FormActionState,
  formData: FormData,
): Promise<FormActionState> {
  const email = await getAccountEmail();
  if (!email) return SESSION_EXPIRED;
  const parsed = profileSchema.safeParse({
    firstName: formData.get("firstName"),
    lastName: formData.get("lastName"),
    phone: formData.get("phone"),
    birthDate: formData.get("birthDate") ?? undefined,
  });
  if (!parsed.success) {
    return { ok: false, message: parsed.error.issues[0]?.message ?? "Revisa los datos." };
  }
  const { birthDate, ...rest } = parsed.data;
  const saved = await repository().updateProfile(email, {
    ...rest,
    birthDate: birthDate ? new Date(`${birthDate}T00:00:00Z`) : null,
  });
  if (!saved) return SESSION_EXPIRED;
  revalidatePath(ACCOUNT_PATH);
  return { ok: true, message: "Datos guardados." };
}

export async function joinClubAction(
  _prev: FormActionState,
  formData: FormData,
): Promise<FormActionState> {
  const email = await getAccountEmail();
  if (!email) return SESSION_EXPIRED;
  if (!confirmationSchema.safeParse({ confirm: formData.get("confirm") }).success) {
    return { ok: false, message: "Para unirte, acepta las condiciones del Beauty Club." };
  }
  const ip = getClientIp(await headers());
  const joined = await repository().joinClub(email, {
    policyVersion: PRIVACY_POLICY_VERSION,
    ipHash: ip ? hashIp(ip, getServerEnv().IP_HASH_SECRET) : null,
  });
  if (!joined) return SESSION_EXPIRED;
  revalidatePath(ACCOUNT_PATH);
  return {
    ok: true,
    message: "Te damos la bienvenida al Beauty Club. Desde ahora cuentan tus visitas.",
  };
}

export async function leaveClubAction(): Promise<FormActionState> {
  const email = await getAccountEmail();
  if (!email) return SESSION_EXPIRED;
  await repository().leaveClub(email);
  revalidatePath(ACCOUNT_PATH);
  return { ok: true, message: "Has salido del Beauty Club. Puedes volver cuando quieras." };
}

export async function deleteAccountAction(
  _prev: FormActionState,
  formData: FormData,
): Promise<FormActionState> {
  const email = await getAccountEmail();
  if (!email) return SESSION_EXPIRED;
  if (!confirmationSchema.safeParse({ confirm: formData.get("confirm") }).success) {
    return {
      ok: false,
      message: "Marca la casilla para confirmar que quieres eliminar tu cuenta.",
    };
  }
  await repository().deleteAccount(email, new Date());
  await endAccountSession();
  redirect(`${ACCOUNT_PATH}?eliminada=1`);
}

export async function signOutAction(): Promise<void> {
  await endAccountSession();
  redirect(ACCOUNT_PATH);
}
