import { UserRound } from "lucide-react";
import Link from "next/link";

import { Wordmark } from "@/components/brand/wordmark";
import { ButtonLink } from "@/components/ui/button";
import { mainNavigation, routes } from "@/config/routes";
import { ACCOUNT_PATH } from "@/modules/account/account-schemas";

import { MobileMenu } from "./mobile-menu";

/** Cabecera fija. Server Component: solo el menú móvil envía JavaScript al navegador. */
export function SiteHeader() {
  const links = mainNavigation.map((key) => routes[key]);

  return (
    <header className="border-sand/70 bg-cream/90 sticky top-0 z-40 border-b backdrop-blur-md">
      <div className="mx-auto flex h-18 max-w-[90rem] items-center justify-between gap-6 px-5 sm:px-8 lg:px-12">
        <Wordmark />

        <nav aria-label="Principal" className="hidden lg:block">
          <ul className="flex items-center gap-1">
            {links.map((link) => (
              <li key={link.href}>
                <Link
                  href={link.href}
                  className="gold-pill text-ink/85 hover:text-ink focus-visible:text-ink inline-block px-4 py-2 text-[0.9375rem]"
                >
                  {link.label}
                </Link>
              </li>
            ))}
          </ul>
        </nav>

        <div className="flex items-center gap-2">
          <Link
            href={ACCOUNT_PATH}
            className="gold-pill text-ink/85 hover:text-ink focus-visible:text-ink hidden items-center gap-2 px-4 py-2 text-[0.9375rem] sm:inline-flex"
          >
            <UserRound aria-hidden="true" className="size-4.5" strokeWidth={1.6} />
            Mi cuenta
          </Link>
          <ButtonLink href={routes.booking.href} size="sm" className="hidden sm:inline-flex">
            {routes.booking.label}
          </ButtonLink>
          <MobileMenu links={links} booking={routes.booking} />
        </div>
      </div>
    </header>
  );
}
