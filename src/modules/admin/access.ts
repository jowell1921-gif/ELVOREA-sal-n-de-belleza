/**
 * Reglas de acceso al panel (lógica pura, sin Next ni Supabase).
 *
 * Supabase Auth identifica (contraseña + segundo factor); los permisos viven en nuestra base de
 * datos (`admin_users`). Nada que venga del token (metadatos) concede permisos.
 */

export type AdminRole = "OWNER" | "STAFF";

export interface AdminIdentity {
  id: string;
  email: string;
  role: AdminRole;
}

/** Datos verificados del token de sesión (salida de `getClaims()`). */
export interface SessionClaims {
  sub: string;
  /** Nivel de autenticación: «aal2» = contraseña + segundo factor verificado. */
  aal?: string;
  is_anonymous?: boolean;
}

export type AdminAccess =
  | { kind: "granted"; admin: AdminIdentity }
  /** Sin sesión válida. */
  | { kind: "login" }
  /** Sesión con contraseña pero sin segundo factor verificado. */
  | { kind: "mfa" }
  /** Sesión completa, pero la persona no es (o ya no es) usuaria activa del panel. */
  | { kind: "forbidden" };

export interface StoredAdmin extends AdminIdentity {
  active: boolean;
}

/**
 * Decide el acceso. El orden importa: sin el segundo factor no se consulta ni se revela si la
 * cuenta tiene permisos en el panel.
 */
export function decideAdminAccess(
  claims: SessionClaims | null,
  admin: StoredAdmin | null,
): AdminAccess {
  if (!claims?.sub || claims.is_anonymous) return { kind: "login" };
  if (claims.aal !== "aal2") return { kind: "mfa" };
  if (!admin || !admin.active || admin.id !== claims.sub) return { kind: "forbidden" };
  return { kind: "granted", admin: { id: admin.id, email: admin.email, role: admin.role } };
}

/** Permisos por rol. Las fases siguientes añaden los suyos (citas, servicios, club…). */
export const ADMIN_PERMISSIONS = {
  "appointments:read": ["OWNER", "STAFF"],
  "appointments:update": ["OWNER", "STAFF"],
  "messages:read": ["OWNER", "STAFF"],
  "messages:update": ["OWNER", "STAFF"],
  /** Supresión de datos personales (RGPD). */
  "messages:delete": ["OWNER"],
  /** Condiciones del Beauty Club: niveles, umbrales y beneficios (E-019). */
  "club:manage": ["OWNER"],
  /** Fase 8 (E-030). Fichas de clientes: el equipo las consulta para atender. */
  "customers:read": ["OWNER", "STAFF"],
  /** Supresión de los datos de un cliente (RGPD). */
  "customers:delete": ["OWNER"],
  /** Categorías y servicios de la carta. */
  "catalog:manage": ["OWNER"],
  /** Profesionales, sus servicios, horario semanal y ausencias. */
  "team:manage": ["OWNER"],
  /** Horario comercial y días de cierre. */
  "schedule:manage": ["OWNER"],
  /** Datos del salón, reglas de reserva y datos legales. */
  "settings:manage": ["OWNER"],
  /** Usuarios del panel: rol y alta/baja. */
  "users:manage": ["OWNER"],
} as const satisfies Record<string, readonly AdminRole[]>;

export type AdminPermission = keyof typeof ADMIN_PERMISSIONS;

export function can(admin: AdminIdentity, permission: AdminPermission): boolean {
  return (ADMIN_PERMISSIONS[permission] as readonly AdminRole[]).includes(admin.role);
}

export const ROLE_LABELS: Record<AdminRole, string> = {
  OWNER: "Propietario",
  STAFF: "Equipo",
};
