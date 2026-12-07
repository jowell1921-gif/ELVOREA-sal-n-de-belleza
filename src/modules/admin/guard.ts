import "server-only";

import { redirect } from "next/navigation";
import { cache } from "react";

import { getPrisma } from "@/lib/server/db";
import { createSupabaseServerClient } from "@/lib/supabase/server";

import {
  can,
  decideAdminAccess,
  type AdminAccess,
  type AdminIdentity,
  type AdminPermission,
  type SessionClaims,
} from "./access";
import { ADMIN_PATHS } from "./paths";

/** Claims verificados de la sesión actual (firma comprobada con `getClaims()`), o `null`. */
export const getSessionClaims = cache(async (): Promise<SessionClaims | null> => {
  const supabase = await createSupabaseServerClient();
  if (!supabase) return null;
  const { data, error } = await supabase.auth.getClaims();
  if (error || !data?.claims?.sub) return null;
  const { sub, aal, is_anonymous } = data.claims;
  return { sub, aal: typeof aal === "string" ? aal : undefined, is_anonymous };
});

/** Acceso de la petición actual (memorizado por petición con `cache`). */
export const getAdminAccess = cache(async (): Promise<AdminAccess> => {
  const claims = await getSessionClaims();
  const preliminary = decideAdminAccess(claims, null);
  // Solo se consulta la base de datos si la sesión ya tiene el segundo factor.
  if (preliminary.kind !== "forbidden" || !claims) return preliminary;
  const admin = await getPrisma().adminUser.findUnique({
    where: { id: claims.sub },
    select: { id: true, email: true, role: true, active: true },
  });
  return decideAdminAccess(claims, admin);
});

/**
 * Exige acceso al panel (y, si se indica, un permiso). Redirige si no lo hay. Se llama al principio
 * de CADA página y de CADA Server Action del panel: el proxy no basta como protección.
 */
export async function requireAdmin(permission?: AdminPermission): Promise<AdminIdentity> {
  const access = await getAdminAccess();
  switch (access.kind) {
    case "login":
      redirect(ADMIN_PATHS.login);
    case "mfa":
      redirect(ADMIN_PATHS.mfa);
    case "forbidden":
      redirect(`${ADMIN_PATHS.login}?error=forbidden`);
    case "granted":
      if (permission && !can(access.admin, permission)) {
        redirect(`${ADMIN_PATHS.home}?error=permission`);
      }
      return access.admin;
  }
}
