"use server";

import { salon } from "@/content/salon";
import { getPrisma } from "@/lib/server/db";
import { toLocalDate } from "@/modules/booking/zoned-time";
import { z } from "zod";

import type { FormActionState } from "../auth-schemas";
import { firstIssue, readWeeklyRanges } from "../form-helpers";
import { requireAdmin } from "../guard";
import { ADMIN_PATHS } from "../paths";
import { refreshPublicSite } from "../site-refresh";
import { createSettingsAdminRepository } from "./settings-admin-repository";
import { closureSchema, readSettingsForm } from "./settings-admin-schemas";

/**
 * Configuración del salón y horario comercial (solo el propietario: `settings:manage` y
 * `schedule:manage`). Validación y permisos en el servidor; la web pública se regenera (E-030).
 */

const repository = () => createSettingsAdminRepository(getPrisma(), salon.timezone);

export async function updateSettingsAction(
  _prev: FormActionState,
  formData: FormData,
): Promise<FormActionState> {
  await requireAdmin("settings:manage");
  const parsed = readSettingsForm(formData);
  if (!parsed.success) return { ok: false, message: firstIssue(parsed.error) };
  await repository().updateSettings(parsed.data);
  refreshPublicSite(ADMIN_PATHS.settings);
  return { ok: true, message: "Configuración guardada y publicada en la web." };
}

export async function updateBusinessHoursAction(
  _prev: FormActionState,
  formData: FormData,
): Promise<FormActionState> {
  await requireAdmin("schedule:manage");
  const parsed = readWeeklyRanges(formData);
  if (!parsed.ok) return { ok: false, message: parsed.message };
  if (parsed.ranges.length === 0) {
    return { ok: false, message: "Indica al menos un día de apertura." };
  }
  await repository().replaceBusinessHours(parsed.ranges);
  refreshPublicSite(ADMIN_PATHS.schedule);
  return {
    ok: true,
    message: "Horario guardado: ya se ve en la web y se aplica a las reservas nuevas.",
  };
}

export async function addClosureAction(
  _prev: FormActionState,
  formData: FormData,
): Promise<FormActionState> {
  await requireAdmin("schedule:manage");
  const parsed = closureSchema.safeParse({
    date: formData.get("date"),
    reason: formData.get("reason"),
  });
  if (!parsed.success) return { ok: false, message: firstIssue(parsed.error) };
  if (parsed.data.date < toLocalDate(new Date(), salon.timezone)) {
    return { ok: false, message: "Esa fecha ya ha pasado." };
  }
  const repo = repository();
  const created = await repo.addClosure(parsed.data.date, parsed.data.reason);
  if (!created) return { ok: false, message: "Ese día ya está cerrado." };
  refreshPublicSite(ADMIN_PATHS.schedule);
  const affected = await repo.activeAppointmentsOn(parsed.data.date);
  return {
    ok: true,
    message:
      affected > 0
        ? `Día cerrado. Ya había ${affected} ${affected === 1 ? "cita" : "citas"} ese día: revísalas en la agenda.`
        : "Día cerrado: ya no se ofrece en las reservas.",
  };
}

export async function deleteClosureAction(id: string): Promise<FormActionState> {
  await requireAdmin("schedule:manage");
  if (!z.uuid().safeParse(id).success) return { ok: false, message: "Cierre no encontrado." };
  const deleted = await repository().deleteClosure(id);
  refreshPublicSite(ADMIN_PATHS.schedule);
  return deleted
    ? { ok: true, message: "Cierre eliminado: ese día vuelve a ofrecerse." }
    : { ok: false, message: "Cierre no encontrado." };
}
