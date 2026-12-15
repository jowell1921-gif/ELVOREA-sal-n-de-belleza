"use server";

import { revalidatePath } from "next/cache";
import { z } from "zod";

import { getPrisma } from "@/lib/server/db";

import type { FormActionState } from "../auth-schemas";
import { checkbox } from "../form-helpers";
import { requireAdmin } from "../guard";
import { ADMIN_PATHS } from "../paths";
import { checkUserChange } from "./user-admin";

/**
 * Rol y alta o baja de un usuario del panel (solo el propietario: `users:manage`). Las cuentas se
 * crean con `npm run admin:user`. Desactivar a alguien le cierra el panel en su próxima petición:
 * `requireAdmin` comprueba `active` en cada página y acción.
 */
const changeSchema = z.object({
  role: z.enum(["OWNER", "STAFF"], { error: "Elige un rol." }),
  active: checkbox,
});

export async function updateAdminUserAction(
  id: string,
  _prev: FormActionState,
  formData: FormData,
): Promise<FormActionState> {
  const admin = await requireAdmin("users:manage");
  if (!z.uuid().safeParse(id).success) return { ok: false, message: "Usuario no encontrado." };
  const parsed = changeSchema.safeParse({
    role: formData.get("role"),
    active: formData.get("active"),
  });
  if (!parsed.success) return { ok: false, message: "Revisa los datos." };

  const prisma = getPrisma();
  const result = await prisma.$transaction(async (tx) => {
    const target = await tx.adminUser.findUnique({
      where: { id },
      select: { id: true, role: true, active: true },
    });
    if (!target) return { ok: false as const, reason: "notFound" as const };
    const activeOwners = await tx.adminUser.count({ where: { role: "OWNER", active: true } });
    const check = checkUserChange({
      actorId: admin.id,
      target,
      change: parsed.data,
      activeOwners,
    });
    if (!check.ok) return check;
    await tx.adminUser.update({ where: { id }, data: parsed.data });
    return { ok: true as const };
  });

  if (!result.ok) {
    const messages = {
      notFound: "Usuario no encontrado.",
      self: "No puedes cambiar tu propio rol ni desactivarte.",
      lastOwner: "Debe quedar al menos un propietario activo.",
    };
    return { ok: false, message: messages[result.reason] };
  }
  revalidatePath(ADMIN_PATHS.users);
  return { ok: true, message: "Usuario guardado." };
}
