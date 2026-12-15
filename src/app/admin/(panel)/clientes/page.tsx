import type { Metadata } from "next";
import Link from "next/link";

import { buttonVariants } from "@/components/ui/button";
import { controlClass } from "@/components/ui/form-field";
import { getPrisma } from "@/lib/server/db";
import { cn } from "@/lib/utils";
import {
  CUSTOMERS_PAGE_SIZE,
  createCustomerAdminRepository,
} from "@/modules/admin/customers/customer-admin-repository";
import { requireAdmin } from "@/modules/admin/guard";
import { ADMIN_PATHS, adminCustomerHref } from "@/modules/admin/paths";

export const metadata: Metadata = { title: "Clientes" };

function pageHref(query: string, page: number) {
  const params = new URLSearchParams();
  if (query) params.set("q", query);
  if (page > 1) params.set("pagina", String(page));
  const search = params.toString();
  return search ? `${ADMIN_PATHS.customers}?${search}` : ADMIN_PATHS.customers;
}

/** Clientes (Fase 8): búsqueda por nombre, correo o teléfono. Propietario y equipo. */
export default async function AdminCustomersPage({ searchParams }: PageProps<"/admin/clientes">) {
  await requireAdmin("customers:read");
  const params = await searchParams;
  const query = (typeof params.q === "string" ? params.q : "").trim().slice(0, 80);
  const requested = Number(typeof params.pagina === "string" ? params.pagina : 1);
  const page = Number.isInteger(requested) && requested > 0 ? Math.min(requested, 1000) : 1;
  const { total, rows } = await createCustomerAdminRepository(getPrisma()).search(query, page);
  const pages = Math.max(1, Math.ceil(total / CUSTOMERS_PAGE_SIZE));

  return (
    <div className="space-y-10">
      <div className="space-y-3">
        <h1 className="font-display text-[2.5rem] leading-tight">Clientes</h1>
        <p className="text-ink-soft max-w-2xl">
          Clientes que han reservado o han entrado en «Mi cuenta». Los datos son personales: ábrelos
          solo para atender al cliente.
        </p>
      </div>

      <form role="search" action={ADMIN_PATHS.customers} className="flex flex-wrap items-end gap-3">
        <div className="flex min-w-64 flex-1 flex-col gap-2">
          <label htmlFor="customer-search" className="text-[0.9375rem] font-medium">
            Buscar por nombre, correo o teléfono
          </label>
          <input
            id="customer-search"
            name="q"
            type="search"
            defaultValue={query}
            maxLength={80}
            className={controlClass(false)}
          />
        </div>
        <button type="submit" className={buttonVariants({ size: "sm" })}>
          Buscar
        </button>
        {query ? (
          <Link
            href={ADMIN_PATHS.customers}
            className={buttonVariants({ variant: "outline", size: "sm" })}
          >
            Ver todos
          </Link>
        ) : null}
      </form>

      <p aria-live="polite" className="text-ink-soft text-sm">
        {total === 0
          ? query
            ? `Ningún cliente coincide con «${query}».`
            : "Todavía no hay clientes."
          : `${total} ${total === 1 ? "cliente" : "clientes"}${query ? ` para «${query}»` : ""}.`}
      </p>

      {rows.length > 0 ? (
        <div className="border-ink/15 overflow-x-auto rounded-lg border bg-white">
          <table className="w-full min-w-[40rem] text-left text-[0.9375rem]">
            <caption className="sr-only">Clientes</caption>
            <thead className="text-ink-soft text-sm">
              <tr>
                <th scope="col" className="px-5 py-3 font-medium">
                  Nombre
                </th>
                <th scope="col" className="px-5 py-3 font-medium">
                  Correo
                </th>
                <th scope="col" className="px-5 py-3 font-medium">
                  Teléfono
                </th>
                <th scope="col" className="px-5 py-3 text-right font-medium">
                  Visitas
                </th>
                <th scope="col" className="px-5 py-3 font-medium">
                  Club
                </th>
              </tr>
            </thead>
            <tbody>
              {rows.map((customer) => (
                <tr key={customer.id} className="border-ink/10 border-t">
                  <td className="px-5 py-3">
                    <Link
                      href={adminCustomerHref(customer.id)}
                      className="hover:text-bronze font-medium underline-offset-4 hover:underline"
                    >
                      {customer.firstName} {customer.lastName}
                    </Link>
                  </td>
                  <td className="px-5 py-3 break-all">{customer.email}</td>
                  <td className="px-5 py-3 tabular-nums">{customer.phone}</td>
                  <td className="px-5 py-3 text-right tabular-nums">
                    {customer._count.appointments}
                  </td>
                  <td className="px-5 py-3">{customer.clubJoinedAt ? "Miembro" : "—"}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      ) : null}

      {pages > 1 ? (
        <nav aria-label="Páginas de clientes" className="flex flex-wrap items-center gap-3">
          {page > 1 ? (
            <Link
              href={pageHref(query, page - 1)}
              className={cn(buttonVariants({ variant: "outline", size: "sm" }))}
            >
              Anterior
            </Link>
          ) : null}
          <span className="text-ink-soft text-sm">
            Página {page} de {pages}
          </span>
          {page < pages ? (
            <Link
              href={pageHref(query, page + 1)}
              className={cn(buttonVariants({ variant: "outline", size: "sm" }))}
            >
              Siguiente
            </Link>
          ) : null}
        </nav>
      ) : null}
    </div>
  );
}
