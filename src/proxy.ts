import { NextResponse, type NextRequest } from "next/server";

import { refreshAdminSession } from "./lib/supabase/proxy-session";
import { ADMIN_PATHS, isPublicAdminPath } from "./modules/admin/paths";

/**
 * Panel (/admin): refresca la sesión de Supabase y, sin sesión, redirige al acceso. Es una mejora
 * de experiencia: la autorización real se comprueba en el servidor en cada página y acción
 * (`requireAdmin`), incluidos el segundo factor y el rol. La web pública no pasa por aquí.
 */
export default async function proxy(request: NextRequest) {
  const { pathname } = request.nextUrl;
  const { response, authenticated } = await refreshAdminSession(request);
  if (!authenticated && !isPublicAdminPath(pathname)) {
    const redirect = NextResponse.redirect(new URL(ADMIN_PATHS.login, request.url));
    // Conserva las cookies que la comprobación haya podido actualizar o borrar.
    for (const cookie of response.cookies.getAll()) redirect.cookies.set(cookie);
    return redirect;
  }
  return response;
}

export const config = {
  matcher: ["/admin", "/admin/:path*"],
};
