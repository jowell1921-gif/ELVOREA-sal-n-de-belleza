"use server";

import { redirect } from "next/navigation";
import { z } from "zod";

import { getPrisma } from "@/lib/server/db";
import { accountRepository } from "@/modules/account/server";

import type { FormActionState } from "../auth-schemas";
import { requireAdmin } from "../guard";
import { adminCustomerHref } from "../paths";

/**
 * Supresión RGPD desde el panel (solo el propietario: `customers:delete`). Reutiliza la misma
 * operación que «Eliminar mi cuenta»: anula las citas futuras (queda constancia de quién lo hizo),
 * anonimiza la ficha, borra los consentimientos y cierra las sesiones. Las citas pasadas se
 * conservan sin datos personales para las estadísticas.
 */
export async function deleteCustomerDataAction(
  id: string,
  _prev: FormActionState,
  formData: FormData,
): Promise<FormActionState> {
  const admin = await requireAdmin("customers:delete");
  if (!z.uuid().safeParse(id).success) return { ok: false, message: "Cliente no encontrado." };
  const customer = await getPrisma().customer.findUnique({
    where: { id },
    select: { email: true, anonymizedAt: true },
  });
  if (!customer || customer.anonymizedAt) {
    return { ok: false, message: "Cliente no encontrado o ya suprimido." };
  }
  // Confirmación escrita: evita suprimir por error a otra persona.
  if (
    String(formData.get("confirmEmail") ?? "")
      .trim()
      .toLowerCase() !== customer.email
  ) {
    return { ok: false, message: "Escribe el correo del cliente para confirmar." };
  }
  await accountRepository().deleteAccount(customer.email, new Date(), { adminUserId: admin.id });
  redirect(`${adminCustomerHref(id)}?suprimido=1`);
}
