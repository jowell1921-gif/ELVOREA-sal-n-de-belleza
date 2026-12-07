"use server";

import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";

import { getPrisma } from "@/lib/server/db";

import type { FormActionState } from "../auth-schemas";
import { requireAdmin } from "../guard";
import { ADMIN_PATHS, adminMessageHref } from "../paths";
import { createMessageAdminRepository } from "./message-admin-repository";
import { deleteMessageSchema, updateMessageStatusSchema } from "./message-admin-schemas";

/** Acciones de la bandeja. Cada una comprueba en el servidor la sesión y el permiso. */

export async function updateMessageStatusAction(
  _prev: FormActionState,
  formData: FormData,
): Promise<FormActionState> {
  const admin = await requireAdmin("messages:update");
  const parsed = updateMessageStatusSchema.safeParse({
    id: formData.get("id"),
    status: formData.get("status"),
  });
  if (!parsed.success) return { ok: false, message: "Elige un estado válido." };

  const updated = await createMessageAdminRepository(getPrisma()).updateStatus(
    parsed.data.id,
    parsed.data.status,
    admin.id,
  );
  if (!updated) return { ok: false, message: "El mensaje ya no existe." };

  revalidatePath(ADMIN_PATHS.messages);
  revalidatePath(adminMessageHref(parsed.data.id));
  return { ok: true, message: "Estado actualizado." };
}

export async function deleteMessageAction(
  _prev: FormActionState,
  formData: FormData,
): Promise<FormActionState> {
  await requireAdmin("messages:delete");
  const parsed = deleteMessageSchema.safeParse({
    id: formData.get("id"),
    confirmation: formData.get("confirmation"),
  });
  if (!parsed.success) {
    return { ok: false, message: "Escribe BORRAR en mayúsculas para confirmar la supresión." };
  }

  await createMessageAdminRepository(getPrisma()).delete(parsed.data.id);
  revalidatePath(ADMIN_PATHS.messages);
  redirect(`${ADMIN_PATHS.messages}?borrado=1`);
}
