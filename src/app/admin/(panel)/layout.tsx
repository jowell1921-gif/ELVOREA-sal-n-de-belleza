import Link from "next/link";
import type { ReactNode } from "react";

import { SignOutButton } from "@/components/admin/mfa-forms";
import { salon } from "@/content/salon";
import { can, ROLE_LABELS, type AdminPermission } from "@/modules/admin/access";
import { requireAdmin } from "@/modules/admin/guard";
import { ADMIN_PATHS } from "@/modules/admin/paths";

/** Cada enlace solo se muestra a quien tiene su permiso (la página lo vuelve a exigir). */
const NAVIGATION: { href: string; label: string; permission?: AdminPermission }[] = [
  { href: ADMIN_PATHS.home, label: "Resumen" },
  { href: ADMIN_PATHS.appointments, label: "Citas" },
  { href: ADMIN_PATHS.messages, label: "Mensajes" },
  { href: ADMIN_PATHS.customers, label: "Clientes", permission: "customers:read" },
  { href: ADMIN_PATHS.services, label: "Servicios", permission: "catalog:manage" },
  { href: ADMIN_PATHS.team, label: "Profesionales", permission: "team:manage" },
  { href: ADMIN_PATHS.schedule, label: "Horarios", permission: "schedule:manage" },
  { href: ADMIN_PATHS.club, label: "Beauty Club", permission: "club:manage" },
  { href: ADMIN_PATHS.settings, label: "Configuración", permission: "settings:manage" },
  { href: ADMIN_PATHS.users, label: "Usuarios", permission: "users:manage" },
  { href: ADMIN_PATHS.account, label: "Mi cuenta" },
];

/** Estructura del panel: exige sesión completa (contraseña + segundo factor) y alta activa. */
export default async function AdminPanelLayout({ children }: { children: ReactNode }) {
  const admin = await requireAdmin();

  return (
    <div className="flex min-h-dvh flex-col">
      <a
        href="#panel-contenido"
        className="bg-ink text-cream fixed top-3 left-3 z-50 -translate-y-24 rounded-full px-5 py-2 font-medium focus-visible:translate-y-0"
      >
        Saltar al contenido
      </a>
      <p className="bg-ink text-cream px-4 py-1.5 text-center text-sm">
        Panel de demostración: el salón es ficticio, pero las citas y los mensajes que ves son
        reales.
      </p>
      <header className="border-ink/15 border-b bg-white">
        <div className="mx-auto flex min-h-16 max-w-6xl flex-wrap items-center justify-between gap-3 px-4 py-2 sm:px-6">
          <div className="flex flex-wrap items-center gap-x-6 gap-y-2">
            <Link href={ADMIN_PATHS.home} className="font-display text-[1.25rem] tracking-[0.2em]">
              {salon.name}
            </Link>
            <nav aria-label="Panel">
              <ul className="flex flex-wrap gap-1">
                {NAVIGATION.filter((item) => !item.permission || can(admin, item.permission)).map(
                  (item) => (
                    <li key={item.href}>
                      <Link
                        href={item.href}
                        className="hover:bg-cream-deep inline-flex min-h-10 items-center rounded-full px-4 text-[0.9375rem]"
                      >
                        {item.label}
                      </Link>
                    </li>
                  ),
                )}
              </ul>
            </nav>
          </div>
          <div className="flex items-center gap-3 text-sm">
            <span className="text-ink-soft hidden md:inline">
              {admin.email} ({ROLE_LABELS[admin.role]})
            </span>
            <SignOutButton />
          </div>
        </div>
      </header>
      <main
        id="panel-contenido"
        tabIndex={-1}
        className="mx-auto w-full max-w-6xl flex-1 px-4 py-10 outline-none sm:px-6"
      >
        {children}
      </main>
    </div>
  );
}
