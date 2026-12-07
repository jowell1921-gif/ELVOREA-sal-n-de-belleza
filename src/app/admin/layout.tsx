import type { Metadata } from "next";
import type { ReactNode } from "react";

/**
 * Panel de administración: sin la cabecera ni el pie públicos y sin indexar. La protección NO está
 * aquí: cada página y cada acción llama a `requireAdmin` en el servidor.
 */
export const metadata: Metadata = {
  title: { default: "Panel", template: "%s · Panel ELVOREA" },
  robots: { index: false, follow: false, nocache: true },
};

// Todo el panel se renderiza en cada petición: el acceso depende de la sesión de quien pide.
export const dynamic = "force-dynamic";

export default function AdminLayout({ children }: { children: ReactNode }) {
  return <div className="min-h-dvh">{children}</div>;
}
