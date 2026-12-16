import type { Metadata, Viewport } from "next";
import type { ReactNode } from "react";

import { salon } from "@/content/salon";
import { CONSENT_DECIDED_SCRIPT } from "@/modules/consent/consent";
import { DEMO_NOTICE_CLOSED_SCRIPT } from "@/modules/demo/demo-notice";
import { allowIndexing, siteUrl } from "@/lib/env";
import { DEFAULT_OG_IMAGE } from "@/lib/seo";
import { fraunces, hanken } from "@/lib/fonts";
import { cn } from "@/lib/utils";

import "./globals.css";

const description =
  "Peluquería, barbería, coloración, manicura y estética unisex en Madrid. Proyecto de demostración de Lowbit Kode con datos ficticios.";

export const metadata: Metadata = {
  metadataBase: siteUrl,
  title: {
    default: `${salon.name} | Salón de belleza unisex en Madrid (demo)`,
    template: `%s | ${salon.name}`,
  },
  description,
  applicationName: salon.name,
  openGraph: {
    type: "website",
    locale: "es_ES",
    siteName: salon.name,
    title: `${salon.name} | Salón de belleza unisex`,
    description,
    images: [DEFAULT_OG_IMAGE],
  },
  formatDetection: { telephone: false, email: false, address: false },
  // Indexación global (E-008): desactivada por defecto en la demo.
  robots: allowIndexing ? { index: true, follow: true } : { index: false, follow: false },
};

export const viewport: Viewport = {
  themeColor: "#f5f0e8",
};

/**
 * Layout raíz: documento, idioma, fuentes y metadatos comunes. La estructura visible la ponen los
 * grupos: `(site)` (web pública) y `admin` (panel).
 */
export default function RootLayout({ children }: { children: ReactNode }) {
  return (
    <html lang="es" className={cn(fraunces.variable, hanken.variable)} suppressHydrationWarning>
      <head>
        {/* Antes de pintar: oculta el banner de cookies si ya hay decisión (E-031) y la ventana de
            demostración si ya se cerró en esta visita (E-033). */}
        <script
          dangerouslySetInnerHTML={{
            __html: `${CONSENT_DECIDED_SCRIPT};${DEMO_NOTICE_CLOSED_SCRIPT}`,
          }}
        />
        {/* Sin JavaScript los botones del banner no funcionarían: no se muestra. */}
        <noscript>
          <style>{"[data-cookie-banner]{display:none}"}</style>
        </noscript>
      </head>
      <body className="min-h-dvh overflow-x-clip">{children}</body>
    </html>
  );
}
