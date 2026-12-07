import Link from "next/link";
import type { ReactNode } from "react";

import { JsonLd } from "@/components/seo/json-ld";
import { buildBreadcrumbJsonLd, type BreadcrumbItem } from "@/lib/structured-data";

import { Container } from "./container";

type PageHeaderProps = {
  title: string;
  /** Migas de pan sin «Inicio» (se añade solo). El último elemento es la página actual. */
  breadcrumbs: BreadcrumbItem[];
  children?: ReactNode;
};

/** Cabecera de las páginas interiores: migas de pan (visibles y en JSON-LD), h1 y entradilla. */
export function PageHeader({ title, breadcrumbs, children }: PageHeaderProps) {
  const trail = [{ name: "Inicio", path: "/" as const }, ...breadcrumbs];

  return (
    <header className="pt-10 pb-14 md:pt-14 lg:pb-20">
      <JsonLd data={buildBreadcrumbJsonLd(breadcrumbs)} />
      <Container>
        <nav aria-label="Migas de pan">
          <ol className="text-ink-soft flex flex-wrap items-center gap-x-2 text-sm">
            {trail.map((item, index) => {
              const isCurrent = index === trail.length - 1;
              return (
                <li key={item.path} className="flex items-center gap-x-2">
                  {index > 0 ? <span aria-hidden="true">/</span> : null}
                  {isCurrent ? (
                    <span aria-current="page" className="text-ink">
                      {item.name}
                    </span>
                  ) : (
                    <Link
                      href={item.path}
                      className="hover:text-bronze underline-offset-4 hover:underline"
                    >
                      {item.name}
                    </Link>
                  )}
                </li>
              );
            })}
          </ol>
        </nav>
        <h1 className="motion-rise text-display mt-8 max-w-4xl">{title}</h1>
        {children ? (
          <div className="motion-rise text-lede text-ink-soft mt-6 max-w-2xl [animation-delay:0.15s]">
            {children}
          </div>
        ) : null}
      </Container>
    </header>
  );
}
