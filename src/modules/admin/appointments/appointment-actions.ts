"use server";

import { revalidatePath } from "next/cache";

import { salon } from "@/content/salon";
import { getPrisma } from "@/lib/server/db";
import { reportError } from "@/lib/server/observability";
import { getMailer } from "@/lib/server/services";
import { canTransition, notifiesCustomer } from "@/modules/booking/appointment-status";
import { buildBookingStatusEmail } from "@/modules/booking/booking-email";
import { toBookingSummary } from "@/modules/booking/booking-summary";
import { siteUrl } from "@/lib/env";
import { ACCOUNT_PATH } from "@/modules/account/account-schemas";
import { buildTierUpEmail } from "@/modules/club/club-email";
import { getCustomerMembership } from "@/modules/club/server";
import { tierReachedByVisit } from "@/modules/club/tier-change";

import type { FormActionState } from "../auth-schemas";
import { requireAdmin } from "../guard";
import { ADMIN_PATHS, adminAppointmentHref } from "../paths";
import { createAppointmentAdminRepository } from "./appointment-admin-repository";
import { changeAppointmentStatusSchema } from "./appointment-admin-schemas";

/**
 * Cambio de estado de una cita desde el panel. Comprueba en el servidor la sesión, el permiso y
 * que el cambio esté permitido (`appointment-status.ts`); avisa al cliente si se confirma o cancela.
 */
export async function changeAppointmentStatusAction(
  _prev: FormActionState,
  formData: FormData,
): Promise<FormActionState> {
  const admin = await requireAdmin("appointments:update");
  const parsed = changeAppointmentStatusSchema.safeParse({
    id: formData.get("id"),
    status: formData.get("status"),
    note: formData.get("note") ?? undefined,
  });
  if (!parsed.success) return { ok: false, message: "La solicitud no es válida." };
  const { id, status, note } = parsed.data;

  const repository = createAppointmentAdminRepository(getPrisma(), salon.timezone);
  const appointment = await repository.get(id);
  if (!appointment) return { ok: false, message: "La cita ya no existe." };
  if (!canTransition(appointment.status, status, appointment.startsAt, new Date())) {
    return { ok: false, message: "Ese cambio de estado no está permitido ahora." };
  }

  const changed = await repository.changeStatus({
    id,
    from: appointment.status,
    to: status,
    adminId: admin.id,
    ...(note ? { note } : {}),
  });
  if (!changed) {
    return { ok: false, message: "Otra persona ha cambiado esta cita. Recarga la página." };
  }

  let message = "Estado actualizado.";
  if (notifiesCustomer(status) && !appointment.customer.anonymizedAt) {
    try {
      const summary = toBookingSummary(
        { ...appointment, professionalName: appointment.professional.name },
        salon.timezone,
      );
      await getMailer().send({
        to: appointment.customer.email,
        ...buildBookingStatusEmail(summary, appointment.customer.firstName, status),
      });
      message = "Estado actualizado. Hemos avisado al cliente por correo.";
    } catch (error) {
      reportError(error, { step: "admin.appointmentEmail", appointmentId: id });
      message = "Estado actualizado, pero el correo al cliente no se ha podido enviar.";
    }
  }

  // Beauty Club: si esta visita completada hace subir de nivel a un miembro, se le avisa (E-019).
  if (
    status === "COMPLETED" &&
    appointment.customer.clubJoinedAt &&
    !appointment.customer.anonymizedAt
  ) {
    try {
      const now = new Date();
      const club = await getCustomerMembership(appointment.customer.id, now);
      const reached =
        club && club.program.active
          ? tierReachedByVisit(club.program, club.visits, appointment.startsAt, now)
          : null;
      if (reached) {
        await getMailer().send({
          to: appointment.customer.email,
          ...buildTierUpEmail(
            appointment.customer.firstName,
            reached,
            new URL(ACCOUNT_PATH, siteUrl).toString(),
          ),
        });
        message = `${message} El cliente sube a ${reached.name} y se le ha avisado.`;
      }
    } catch (error) {
      reportError(error, { step: "admin.tierUpEmail", appointmentId: id });
    }
  }

  revalidatePath(ADMIN_PATHS.appointments);
  revalidatePath(adminAppointmentHref(id));
  revalidatePath(ADMIN_PATHS.home);
  return { ok: true, message };
}
