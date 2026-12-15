"use server";

import { redirect } from "next/navigation";
import { z } from "zod";

import { salon } from "@/content/salon";
import { getPrisma } from "@/lib/server/db";

import type { FormActionState } from "../auth-schemas";
import { firstIssue, readWeeklyRanges } from "../form-helpers";
import { requireAdmin } from "../guard";
import { ADMIN_PATHS, adminProfessionalHref } from "../paths";
import { refreshPublicSite } from "../site-refresh";
import { createTeamAdminRepository } from "./team-admin-repository";
import { readProfessionalForm, readTimeOffForm } from "./team-admin-schemas";

/**
 * Equipo (solo el propietario: `team:manage`). Cada acción vuelve a comprobar sesión y permiso,
 * valida en el servidor y regenera la web pública (E-030). La disponibilidad de las reservas ya
 * tiene en cuenta horario, ausencias y profesionales inactivos.
 */

const repository = () => createTeamAdminRepository(getPrisma(), salon.timezone);
const uuid = z.uuid();

const plural = (count: number, one: string, many: string) => `${count} ${count === 1 ? one : many}`;

export async function createProfessionalAction(
  _prev: FormActionState,
  formData: FormData,
): Promise<FormActionState> {
  await requireAdmin("team:manage");
  const parsed = readProfessionalForm(formData);
  if (!parsed.success) return { ok: false, message: firstIssue(parsed.error) };
  const repo = repository();
  const hours = await repo.businessHours();
  const created = await repo.create(
    parsed.data,
    hours.map((row) => ({ weekday: row.weekday, startsAt: row.opensAt, endsAt: row.closesAt })),
  );
  refreshPublicSite(ADMIN_PATHS.team);
  redirect(adminProfessionalHref(created.id));
}

export async function updateProfessionalAction(
  id: string,
  _prev: FormActionState,
  formData: FormData,
): Promise<FormActionState> {
  await requireAdmin("team:manage");
  if (!uuid.safeParse(id).success) return { ok: false, message: "Profesional no encontrado." };
  const parsed = readProfessionalForm(formData);
  if (!parsed.success) return { ok: false, message: firstIssue(parsed.error) };
  const repo = repository();
  await repo.update(id, parsed.data);
  refreshPublicSite(ADMIN_PATHS.team, adminProfessionalHref(id));
  if (!parsed.data.active) {
    const upcoming = await repo.upcomingActive(id, new Date());
    if (upcoming > 0) {
      return {
        ok: true,
        message: `Guardado y desactivado: ya no recibe reservas nuevas. Tiene ${plural(upcoming, "cita futura", "citas futuras")}: revísalas en la agenda.`,
      };
    }
  }
  return { ok: true, message: "Profesional guardado." };
}

export async function updateScheduleAction(
  id: string,
  _prev: FormActionState,
  formData: FormData,
): Promise<FormActionState> {
  await requireAdmin("team:manage");
  if (!uuid.safeParse(id).success) return { ok: false, message: "Profesional no encontrado." };
  const parsed = readWeeklyRanges(formData);
  if (!parsed.ok) return { ok: false, message: parsed.message };
  await repository().replaceSchedule(id, parsed.ranges);
  refreshPublicSite(adminProfessionalHref(id));
  return {
    ok: true,
    message:
      "Horario guardado. Las reservas nuevas solo se ofrecen dentro del horario del salón y de este horario. Las citas ya reservadas no cambian.",
  };
}

export async function addTimeOffAction(
  id: string,
  _prev: FormActionState,
  formData: FormData,
): Promise<FormActionState> {
  await requireAdmin("team:manage");
  if (!uuid.safeParse(id).success) return { ok: false, message: "Profesional no encontrado." };
  const parsed = readTimeOffForm(formData);
  if (!parsed.success) return { ok: false, message: firstIssue(parsed.error) };
  const repo = repository();
  const { startsAt, endsAt } = await repo.addTimeOff(id, parsed.data);
  refreshPublicSite(adminProfessionalHref(id));
  const affected = await repo.upcomingActive(id, startsAt, endsAt);
  return {
    ok: true,
    message:
      affected > 0
        ? `Ausencia guardada. Coincide con ${plural(affected, "cita", "citas")} ya reservada${affected === 1 ? "" : "s"}: revísala${affected === 1 ? "" : "s"} en la agenda.`
        : "Ausencia guardada: esas horas ya no se ofrecen al reservar.",
  };
}

export async function deleteTimeOffAction(id: string, timeOffId: string): Promise<FormActionState> {
  await requireAdmin("team:manage");
  if (!uuid.safeParse(id).success || !uuid.safeParse(timeOffId).success) {
    return { ok: false, message: "Ausencia no encontrada." };
  }
  const deleted = await repository().deleteTimeOff(id, timeOffId);
  refreshPublicSite(adminProfessionalHref(id));
  return deleted
    ? { ok: true, message: "Ausencia eliminada." }
    : { ok: false, message: "Ausencia no encontrada." };
}

export async function deleteProfessionalAction(id: string): Promise<FormActionState> {
  await requireAdmin("team:manage");
  if (!uuid.safeParse(id).success) return { ok: false, message: "Profesional no encontrado." };
  const result = await repository().delete(id);
  if (!result.ok) {
    return {
      ok: false,
      message:
        result.reason === "inUse"
          ? "Tiene citas o un usuario del panel: desactívalo para conservar el historial."
          : "Profesional no encontrado.",
    };
  }
  refreshPublicSite(ADMIN_PATHS.team);
  redirect(ADMIN_PATHS.team);
}
