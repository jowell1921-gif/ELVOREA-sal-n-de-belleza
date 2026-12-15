import type { ReactNode } from "react";

import { SiteShell } from "@/components/layout/site-shell";

/**
 * Datos del panel (E-030): todas las páginas públicas se regeneran al guardar en el panel
 * (revalidatePath del layout) y, como red de seguridad, cada hora.
 */
export const revalidate = 3600;

/** Layout de la web pública. El panel (/admin) tiene el suyo, sin la cabecera ni el pie públicos. */
export default function SiteLayout({ children }: { children: ReactNode }) {
  return <SiteShell>{children}</SiteShell>;
}
