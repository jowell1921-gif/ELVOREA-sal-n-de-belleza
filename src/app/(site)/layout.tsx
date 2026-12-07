import type { ReactNode } from "react";

import { SiteShell } from "@/components/layout/site-shell";

/** Layout de la web pública. El panel (/admin) tiene el suyo, sin la cabecera ni el pie públicos. */
export default function SiteLayout({ children }: { children: ReactNode }) {
  return <SiteShell>{children}</SiteShell>;
}
