import Link from "next/link";

import { Wordmark } from "@/components/brand/wordmark";
import { CookieSettingsButton } from "@/components/consent/cookie-settings-button";
import { legalNavigation, mainNavigation, routes } from "@/config/routes";
import { getSiteData } from "@/modules/site/server";

const footerLinkClass = "text-cream/75 transition-colors hover:text-champagne";

export async function SiteFooter() {
  const { salon } = await getSiteData();
  const year = new Date().getFullYear();

  return (
    <footer className="theme-dark bg-ink text-cream pt-20 pb-28 sm:pb-12">
      <div className="mx-auto grid max-w-[90rem] gap-12 px-5 sm:px-8 md:grid-cols-2 lg:grid-cols-[1.4fr_1fr_1fr_1fr] lg:px-12">
        <div className="max-w-sm">
          <Wordmark className="text-[1.75rem]" />
          <p className="text-cream/75 mt-5">{salon.description}</p>
        </div>

        <div>
          <h2 className="text-champagne font-sans text-sm font-semibold">Visítanos</h2>
          <address className="text-cream/75 mt-4 space-y-1 not-italic">
            <p>{salon.address.street}</p>
            <p>
              {salon.address.postalCode} {salon.address.city}
            </p>
            <p className="pt-3">{salon.phoneDisplay}</p>
            <p>{salon.email}</p>
          </address>
        </div>

        <nav aria-label="Pie de página">
          <h2 className="text-champagne font-sans text-sm font-semibold">El salón</h2>
          <ul className="mt-4 space-y-2">
            {[...mainNavigation, "booking" as const, "challenge" as const].map((key) => (
              <li key={key}>
                <Link href={routes[key].href} className={footerLinkClass}>
                  {routes[key].label}
                </Link>
              </li>
            ))}
          </ul>
        </nav>

        <nav aria-label="Información legal">
          <h2 className="text-champagne font-sans text-sm font-semibold">Legal</h2>
          <ul className="mt-4 space-y-2">
            {legalNavigation.map((key) => (
              <li key={key}>
                <Link href={routes[key].href} className={footerLinkClass}>
                  {routes[key].label}
                </Link>
              </li>
            ))}
            <li>
              <CookieSettingsButton
                className={`${footerLinkClass} gold-pill text-pill hover:text-ink focus-visible:text-ink`}
              />
            </li>
          </ul>
        </nav>
      </div>

      <div className="mx-auto mt-16 max-w-[90rem] px-5 sm:px-8 lg:px-12">
        <div className="border-cream/15 text-cream/65 flex flex-col gap-4 border-t pt-8 text-sm md:flex-row md:items-start md:justify-between">
          {salon.isDemo ? (
            <p className="max-w-2xl">
              {salon.name} es un proyecto de demostración. El salón, sus precios, su equipo, las
              opiniones, la dirección y los datos de contacto son ficticios.
            </p>
          ) : null}
          <p className="shrink-0">
            © {year} {salon.name}. Diseño y desarrollo web:{" "}
            <a
              href="https://lowbitkode.com"
              className="text-cream decoration-champagne/60 hover:text-champagne underline underline-offset-4 transition-colors"
            >
              Lowbit Kode
            </a>
          </p>
        </div>
      </div>
    </footer>
  );
}
