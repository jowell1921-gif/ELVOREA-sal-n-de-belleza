import "server-only";

import { cookies } from "next/headers";

import { getCustomerAuthService } from "@/modules/customer-auth/server";
import { CUSTOMER_SESSION_COOKIE } from "@/modules/customer-auth/session-cookie";

/** Correo verificado de la sesión del cliente (E-016), o null si no hay sesión válida. */
export async function getAccountEmail(): Promise<string | null> {
  const token = (await cookies()).get(CUSTOMER_SESSION_COOKIE)?.value;
  return getCustomerAuthService().getSessionEmail(token);
}

/** Cierra la sesión en el servidor y borra la cookie. */
export async function endAccountSession(): Promise<void> {
  const store = await cookies();
  await getCustomerAuthService().signOut(store.get(CUSTOMER_SESSION_COOKIE)?.value);
  store.delete(CUSTOMER_SESSION_COOKIE);
}
