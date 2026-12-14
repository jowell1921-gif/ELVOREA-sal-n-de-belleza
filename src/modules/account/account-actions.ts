"use server";

import { revalidatePath } from "next/cache";
import { headers } from "next/headers";
import { redirect } from "next/navigation";

import { getClientIp } from "@/lib/server/request";
import type { FormActionState } from "@/modules/admin/auth-schemas";

import { ACCOUNT_PATH, appointmentIdSchema, confirmationSchema } from "./account-schemas";
import {
  cancelAccountAppointment,
  deleteAccount,
  joinAccountClub,
  leaveAccountClub,
  updateAccountProfile,
} from "./account-service";
import { endAccountSession, getAccountEmail } from "./session";

/**
 * Acciones del área «Mi cuenta» de la web (E-019): solo transporte. Las reglas están en
 * `account-service.ts`, que comparte la API de la app (E-021). El correo sale siempre de la sesión
 * verificada, nunca del formulario; Next.js rechaza las acciones enviadas desde otras webs.
 */

const SESSION_EXPIRED: FormActionState = {
  ok: false,
  message: "Tu sesión ha caducado. Vuelve a entrar con tu correo.",
};

export async function cancelAppointmentAction(
  _prev: FormActionState,
  formData: FormData,
): Promise<FormActionState> {
  const email = await getAccountEmail();
  if (!email) return SESSION_EXPIRED;
  const parsed = appointmentIdSchema.safeParse({ id: formData.get("id") });
  if (!parsed.success) return { ok: false, message: "La solicitud no es válida." };

  const result = await cancelAccountAppointment(email, parsed.data.id);
  switch (result.kind) {
    case "notFound":
      return { ok: false, message: "No encontramos esa cita." };
    case "notActive":
      return { ok: false, message: "Esta cita ya no se puede anular. Recarga la página." };
    case "tooLate":
      return {
        ok: false,
        message: `Solo se puede anular desde aquí hasta ${result.cutoffHours} horas antes. Llama o escribe al salón.`,
      };
    case "cancelled":
      revalidatePath(ACCOUNT_PATH);
      return { ok: true, message: "Cita anulada. Te hemos enviado la confirmación por correo." };
  }
}

export async function updateProfileAction(
  _prev: FormActionState,
  formData: FormData,
): Promise<FormActionState> {
  const email = await getAccountEmail();
  if (!email) return SESSION_EXPIRED;
  const result = await updateAccountProfile(email, {
    firstName: formData.get("firstName"),
    lastName: formData.get("lastName"),
    phone: formData.get("phone"),
    birthDate: formData.get("birthDate") ?? undefined,
  });
  if (result.kind === "invalid") {
    return { ok: false, message: result.issues[0]?.message ?? "Revisa los datos." };
  }
  if (result.kind === "noProfile") return SESSION_EXPIRED;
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
  if (!(await joinAccountClub(email, getClientIp(await headers())))) return SESSION_EXPIRED;
  revalidatePath(ACCOUNT_PATH);
  return {
    ok: true,
    message: "Te damos la bienvenida al Beauty Club. Desde ahora cuentan tus visitas.",
  };
}

export async function leaveClubAction(): Promise<FormActionState> {
  const email = await getAccountEmail();
  if (!email) return SESSION_EXPIRED;
  await leaveAccountClub(email);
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
  await deleteAccount(email);
  await endAccountSession();
  redirect(`${ACCOUNT_PATH}?eliminada=1`);
}

export async function signOutAction(): Promise<void> {
  await endAccountSession();
  redirect(ACCOUNT_PATH);
}
