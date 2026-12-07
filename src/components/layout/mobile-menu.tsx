"use client";

import Link from "next/link";
import { useRef } from "react";
import { Menu, X } from "lucide-react";

import { buttonVariants } from "@/components/ui/button";
import type { RouteEntry } from "@/config/routes";
import { ACCOUNT_PATH } from "@/modules/account/account-schemas";

type MobileMenuProps = {
  links: RouteEntry[];
  booking: RouteEntry;
};

/**
 * Menú móvil con <dialog> nativo en modo modal: el navegador gestiona el foco atrapado, la tecla
 * Escape y el fondo inerte, sin dependencias. La animación de apertura está en globals.css.
 */
export function MobileMenu({ links, booking }: MobileMenuProps) {
  const dialogRef = useRef<HTMLDialogElement>(null);

  const open = () => dialogRef.current?.showModal();
  const close = () => dialogRef.current?.close();

  return (
    <div className="lg:hidden">
      <button
        type="button"
        onClick={open}
        aria-haspopup="dialog"
        aria-controls="menu-movil"
        className="text-ink hover:bg-cream-deep inline-flex size-11 items-center justify-center rounded-full transition-colors"
      >
        <Menu aria-hidden="true" className="size-6" strokeWidth={1.5} />
        <span className="sr-only">Abrir menú</span>
      </button>

      <dialog
        ref={dialogRef}
        id="menu-movil"
        aria-label="Menú"
        className="menu-dialog bg-cream text-ink backdrop:bg-ink/40 m-0 h-dvh max-h-none w-full max-w-none p-0"
        onClick={(event) => {
          // Un clic en el fondo del propio diálogo (fuera del contenido) lo cierra.
          if (event.target === event.currentTarget) close();
        }}
      >
        <div className="flex min-h-full flex-col px-5 pt-5 pb-10 sm:px-8">
          <div className="flex justify-end">
            <button
              type="button"
              onClick={close}
              className="hover:bg-cream-deep inline-flex size-11 items-center justify-center rounded-full transition-colors"
            >
              <X aria-hidden="true" className="size-6" strokeWidth={1.5} />
              <span className="sr-only">Cerrar menú</span>
            </button>
          </div>

          <nav aria-label="Principal (móvil)" className="mt-6">
            <ul className="space-y-1">
              {links.map((link) => (
                <li key={link.href}>
                  <Link
                    href={link.href}
                    onClick={close}
                    className="font-display hover:text-bronze block py-3 text-[2.25rem] leading-tight transition-colors"
                  >
                    {link.label}
                  </Link>
                </li>
              ))}
            </ul>
          </nav>

          <div className="mt-auto space-y-3 pt-10">
            <Link
              href={ACCOUNT_PATH}
              onClick={close}
              className={buttonVariants({ variant: "outline", className: "w-full" })}
            >
              Mi cuenta
            </Link>
            <Link
              href={booking.href}
              onClick={close}
              className={buttonVariants({ className: "w-full" })}
            >
              {booking.label}
            </Link>
          </div>
        </div>
      </dialog>
    </div>
  );
}
