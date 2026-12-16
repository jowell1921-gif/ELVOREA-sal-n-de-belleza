/**
 * Ventana de aviso de demostración (E-033). Sustituye a la franja fija de la cabecera: aparece al
 * entrar y, al cerrarla, una cookie de sesión evita que vuelva a salir en cada página de la misma
 * visita. Al cerrar el navegador la cookie desaparece y la próxima visita vuelve a avisar.
 * Lógica pura, sin acceso al navegador: se prueba de forma aislada.
 */
export const DEMO_NOTICE_COOKIE = "elvorea_aviso_demo";

/**
 * Script en línea del <head>: si la persona ya cerró el aviso en esta visita, marca <html> con
 * `data-demo-notice="closed"` y el CSS lo oculta antes del primer pintado (sin parpadeo).
 */
export const DEMO_NOTICE_CLOSED_SCRIPT = `document.cookie.split(";").some(function(c){return c.trim().indexOf("${DEMO_NOTICE_COOKIE}=")===0})&&document.documentElement.setAttribute("data-demo-notice","closed")`;

/** Cookie de sesión (sin Max-Age): dura hasta que se cierra el navegador. */
export function buildDemoNoticeCookie(secure: boolean): string {
  return [
    `${DEMO_NOTICE_COOKIE}=closed`,
    "Path=/",
    "SameSite=Lax",
    ...(secure ? ["Secure"] : []),
  ].join("; ");
}
