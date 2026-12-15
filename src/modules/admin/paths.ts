/** Rutas del panel (fuente única para enlaces, redirecciones y el proxy). */
export const ADMIN_PATHS = {
  home: "/admin",
  login: "/admin/acceso",
  mfa: "/admin/verificacion",
  appointments: "/admin/citas",
  messages: "/admin/mensajes",
  club: "/admin/beauty-club",
  customers: "/admin/clientes",
  services: "/admin/servicios",
  team: "/admin/profesionales",
  schedule: "/admin/horarios",
  settings: "/admin/configuracion",
  users: "/admin/usuarios",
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

export function adminCustomerHref(id: string): string {
  return `${ADMIN_PATHS.customers}/${id}`;
}

export function adminServiceHref(id: string): string {
  return `${ADMIN_PATHS.services}/${id}`;
}

export function adminProfessionalHref(id: string): string {
  return `${ADMIN_PATHS.team}/${id}`;
}
