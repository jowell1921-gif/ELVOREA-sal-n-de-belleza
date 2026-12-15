import type { AdminRole } from "@/generated/prisma/enums";

/**
 * Reglas de los usuarios del panel (Fase 8, E-030). Puras para poder probarlas: nadie se quita
 * permisos a sí mismo (evita quedarse fuera por error) y siempre queda al menos un propietario
 * activo.
 */
export type AdminUserChange = { role: AdminRole; active: boolean };

export type UserChangeCheck = { ok: true } | { ok: false; reason: "self" | "lastOwner" };

export function checkUserChange(input: {
  actorId: string;
  target: { id: string; role: AdminRole; active: boolean };
  change: AdminUserChange;
  activeOwners: number;
}): UserChangeCheck {
  const { actorId, target, change, activeOwners } = input;
  const unchanged = target.role === change.role && target.active === change.active;
  if (unchanged) return { ok: true };
  if (target.id === actorId) return { ok: false, reason: "self" };
  const wasActiveOwner = target.role === "OWNER" && target.active;
  const staysActiveOwner = change.role === "OWNER" && change.active;
  if (wasActiveOwner && !staysActiveOwner && activeOwners <= 1) {
    return { ok: false, reason: "lastOwner" };
  }
  return { ok: true };
}
