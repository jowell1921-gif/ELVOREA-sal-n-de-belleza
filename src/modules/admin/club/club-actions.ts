"use server";

import { revalidatePath } from "next/cache";

import { routes } from "@/config/routes";
import { updateCancellationHours } from "@/modules/account/server";
import { clubRepository } from "@/modules/club/server";

import type { FormActionState } from "../auth-schemas";
import { requireAdmin } from "../guard";
import { ADMIN_PATHS } from "../paths";
import {
  benefitIdSchema,
  createBenefitSchema,
  programSchema,
  readTiersForm,
  tiersSchema,
  updateBenefitSchema,
} from "./club-admin-schemas";

/**
 * Gestión del Beauty Club (solo el propietario: `club:manage`). Cada acción vuelve a comprobar
 * sesión y permiso en el servidor y regenera la página pública del club (D5).
 */

function refresh() {
  revalidatePath(ADMIN_PATHS.club);
  revalidatePath(routes.club.href);
}

const firstIssue = (error: { issues: { message: string }[] }) =>
  error.issues[0]?.message ?? "Revisa los datos.";

export async function updateProgramAction(
  _prev: FormActionState,
  formData: FormData,
): Promise<FormActionState> {
  await requireAdmin("club:manage");
  const parsed = programSchema.safeParse({
    windowMonths: formData.get("windowMonths"),
    active: formData.get("active"),
    cancellationHours: formData.get("cancellationHours"),
  });
  if (!parsed.success) return { ok: false, message: firstIssue(parsed.error) };
  const { cancellationHours, ...program } = parsed.data;
  await clubRepository().updateProgram(program);
  await updateCancellationHours(cancellationHours);
  refresh();
  return { ok: true, message: "Condiciones guardadas." };
}

export async function updateTiersAction(
  _prev: FormActionState,
  formData: FormData,
): Promise<FormActionState> {
  await requireAdmin("club:manage");
  const parsed = tiersSchema.safeParse(readTiersForm(formData));
  if (!parsed.success) return { ok: false, message: firstIssue(parsed.error) };
  const repository = clubRepository();
  for (const { code, ...data } of parsed.data) await repository.updateTier(code, data);
  refresh();
  return { ok: true, message: "Niveles guardados." };
}

export async function createBenefitAction(
  _prev: FormActionState,
  formData: FormData,
): Promise<FormActionState> {
  await requireAdmin("club:manage");
  const parsed = createBenefitSchema.safeParse({
    tierCode: formData.get("tierCode"),
    title: formData.get("title"),
    description: formData.get("description"),
  });
  if (!parsed.success) return { ok: false, message: firstIssue(parsed.error) };
  await clubRepository().createBenefit(parsed.data);
  refresh();
  return { ok: true, message: "Beneficio añadido en borrador. Apruébalo para publicarlo." };
}

export async function updateBenefitAction(
  _prev: FormActionState,
  formData: FormData,
): Promise<FormActionState> {
  await requireAdmin("club:manage");
  const parsed = updateBenefitSchema.safeParse({
    id: formData.get("id"),
    title: formData.get("title"),
    description: formData.get("description"),
    status: formData.get("status"),
  });
  if (!parsed.success) return { ok: false, message: firstIssue(parsed.error) };
  const { id, ...data } = parsed.data;
  if (!(await clubRepository().updateBenefit(id, data))) {
    return { ok: false, message: "Ese beneficio ya no existe. Recarga la página." };
  }
  refresh();
  return {
    ok: true,
    message: data.status === "APPROVED" ? "Guardado y publicado." : "Guardado como borrador.",
  };
}

export async function deleteBenefitAction(
  _prev: FormActionState,
  formData: FormData,
): Promise<FormActionState> {
  await requireAdmin("club:manage");
  const parsed = benefitIdSchema.safeParse({ id: formData.get("id") });
  if (!parsed.success) return { ok: false, message: "La solicitud no es válida." };
  await clubRepository().deleteBenefit(parsed.data.id);
  refresh();
  return { ok: true, message: "Beneficio eliminado." };
}
