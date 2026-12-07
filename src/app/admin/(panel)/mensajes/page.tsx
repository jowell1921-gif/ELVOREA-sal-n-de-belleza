import type { Metadata } from "next";
import Link from "next/link";

import { formatDateTime } from "@/components/admin/format";
import { StatusBadge } from "@/components/admin/status-badge";
import { buttonVariants } from "@/components/ui/button";
import { controlClass } from "@/components/ui/form-field";
import { getPrisma } from "@/lib/server/db";
import { cn } from "@/lib/utils";
import { requireAdmin } from "@/modules/admin/guard";
import { createMessageAdminRepository } from "@/modules/admin/messages/message-admin-repository";
import {
  CONTACT_STATUS_LABELS,
  CONTACT_STATUSES,
  parseMessageFilters,
  type MessageFilters,
} from "@/modules/admin/messages/message-admin-schemas";
import { ADMIN_PATHS, adminMessageHref } from "@/modules/admin/paths";
import { contactTopicLabel } from "@/modules/contact/contact-repository";

export const metadata: Metadata = { title: "Mensajes" };

/** URL de la bandeja con los filtros indicados (los vacíos no aparecen). */
function messagesHref(filters: Partial<MessageFilters>): string {
  const params = new URLSearchParams();
  if (filters.status) params.set("estado", filters.status);
  if (filters.search) params.set("q", filters.search);
  if (filters.page && filters.page > 1) params.set("pagina", String(filters.page));
  const query = params.toString();
  return query ? `${ADMIN_PATHS.messages}?${query}` : ADMIN_PATHS.messages;
}

export default async function AdminMessagesPage({ searchParams }: PageProps<"/admin/mensajes">) {
  await requireAdmin("messages:read");
  const params = await searchParams;
  const filters = parseMessageFilters(params);
  const { items, total, pages } = await createMessageAdminRepository(getPrisma()).list(filters);

  const tabs = [
    { status: undefined, label: "Todos" },
    ...CONTACT_STATUSES.map((status) => ({ status, label: CONTACT_STATUS_LABELS[status] })),
  ];

  return (
    <div className="space-y-8">
      <h1 className="font-display text-[2.5rem] leading-tight">Mensajes</h1>

      {params["borrado"] ? (
        <p role="status" className="text-bronze">
          Mensaje borrado definitivamente.
        </p>
      ) : null}

      <nav aria-label="Filtrar por estado">
        <ul className="flex flex-wrap gap-2">
          {tabs.map((tab) => {
            const active = tab.status === filters.status;
            return (
              <li key={tab.label}>
                <Link
                  href={messagesHref({ status: tab.status, search: filters.search })}
                  aria-current={active ? "page" : undefined}
                  className={cn(
                    "inline-flex min-h-10 items-center rounded-full border px-4",
                    active ? "bg-ink text-cream border-ink" : "border-ink/20 hover:border-ink",
                  )}
                >
                  {tab.label}
                </Link>
              </li>
            );
          })}
        </ul>
      </nav>

      <form method="get" role="search" className="flex max-w-xl flex-wrap items-end gap-3">
        {filters.status ? <input type="hidden" name="estado" value={filters.status} /> : null}
        <div className="flex min-w-60 flex-1 flex-col gap-2">
          <label htmlFor="message-search" className="text-[0.9375rem] font-medium">
            Buscar por nombre, correo o texto
          </label>
          <input
            id="message-search"
            name="q"
            type="search"
            defaultValue={filters.search}
            className={controlClass(false)}
          />
        </div>
        <button
          type="submit"
          className={cn(buttonVariants({ variant: "outline", size: "sm" }), "h-12")}
        >
          Buscar
        </button>
      </form>

      <p className="text-ink-soft" aria-live="polite">
        {total === 1 ? "1 mensaje" : `${total} mensajes`}
      </p>

      {items.length === 0 ? (
        <p className="border-ink/15 rounded-sm border bg-white p-8 text-center">
          No hay mensajes con estos filtros.
        </p>
      ) : (
        <ul className="divide-ink/10 border-ink/15 divide-y rounded-sm border bg-white">
          {items.map((item) => (
            <li key={item.id}>
              <Link
                href={adminMessageHref(item.id)}
                className="hover:bg-cream grid gap-1 px-5 py-4 sm:grid-cols-[1fr_auto] sm:gap-x-6"
              >
                <span className={cn(item.status === "NEW" && "font-semibold")}>
                  {item.name}{" "}
                  <span className="text-ink-soft font-normal">
                    · {contactTopicLabel(item.topic)}
                  </span>
                </span>
                <span className="sm:row-span-2 sm:self-center">
                  <StatusBadge status={item.status} />
                </span>
                <span className="text-ink-soft line-clamp-1 text-[0.9375rem]">
                  {formatDateTime(item.createdAt)}: {item.message}
                </span>
              </Link>
            </li>
          ))}
        </ul>
      )}

      {pages > 1 ? (
        <nav aria-label="Páginas" className="flex items-center gap-4">
          {filters.page > 1 ? (
            <Link
              href={messagesHref({ ...filters, page: filters.page - 1 })}
              className="underline underline-offset-4"
            >
              Anteriores
            </Link>
          ) : null}
          <span className="text-ink-soft">
            Página {filters.page} de {pages}
          </span>
          {filters.page < pages ? (
            <Link
              href={messagesHref({ ...filters, page: filters.page + 1 })}
              className="underline underline-offset-4"
            >
              Siguientes
            </Link>
          ) : null}
        </nav>
      ) : null}
    </div>
  );
}
