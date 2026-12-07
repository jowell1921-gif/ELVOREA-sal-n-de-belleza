/** Rutas del panel (fuente única para enlaces, redirecciones y el proxy). */
export const ADMIN_PATHS = {
  home: "/admin",
  login: "/admin/acceso",
  mfa: "/admin/verificacion",
  appointments: "/admin/citas",
  messages: "/admin/mensajes",
  club: "/admin/beauty-club",
  account: "/admin/cuenta",
} as const;

/** Rutas del panel accesibles sin sesión. */
const PUBLIC_ADMIN_PATHS: readonly string[] = [ADMIN_PATHS.login];

export function isPublicAdminPath(pathname: string): boolean {
  return PUBLIC_ADMIN_PATHS.includes(pathname);
}

export function adminMessageHref(id: string): string {
  return `${ADMIN_PATHS.messages}/${id}`;
}

export function adminAppointmentHref(id: string): string {
  return `${ADMIN_PATHS.appointments}/${id}`;
}
