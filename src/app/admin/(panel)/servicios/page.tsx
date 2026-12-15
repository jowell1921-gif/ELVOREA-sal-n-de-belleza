import type { Metadata } from "next";
import Link from "next/link";

import { ActionForm } from "@/components/admin/action-form";
import {
  NumberField,
  SelectField,
  TextAreaField,
  TextField,
  CheckboxField,
} from "@/components/admin/fields";
import { ServiceFormFields } from "@/components/admin/service-form-fields";
import { routes, serviceCategoryHref } from "@/config/routes";
import { formatDuration, formatPrice } from "@/lib/format";
import { getPrisma } from "@/lib/server/db";
import {
  createCategoryAction,
  createServiceAction,
  deleteCategoryFormAction,
  updateCategoryAction,
} from "@/modules/admin/catalog/catalog-actions";
import { createCatalogAdminRepository } from "@/modules/admin/catalog/catalog-admin-repository";
import {
  CATEGORY_IMAGE_PREFIXES,
  imageOptions,
} from "@/modules/admin/catalog/catalog-admin-schemas";
import { requireAdmin } from "@/modules/admin/guard";
import { adminServiceHref } from "@/modules/admin/paths";

export const metadata: Metadata = { title: "Servicios" };

const IMAGE_OPTIONS = imageOptions(CATEGORY_IMAGE_PREFIXES);

/** Carta del salón (Fase 8): categorías y servicios. Solo el propietario. */
export default async function AdminServicesPage() {
  await requireAdmin("catalog:manage");
  const repository = createCatalogAdminRepository(getPrisma());
  const [categories, professionals] = await Promise.all([
    repository.listCategories(),
    repository.professionalOptions(),
  ]);

  return (
    <div className="space-y-14">
      <div className="space-y-3">
        <h1 className="font-display text-[2.5rem] leading-tight">Servicios</h1>
        <p className="text-ink-soft max-w-2xl">
          Lo que guardes aquí se publica en la web al momento. Las citas ya reservadas conservan el
          nombre, el precio y la duración con los que se reservaron. Un servicio con citas no se
          borra: se desactiva.{" "}
          <Link
            href={routes.services.href}
            className="hover:text-bronze underline underline-offset-4"
          >
            Ver la carta pública
          </Link>
          .
        </p>
      </div>

      <section aria-labelledby="carta-title" className="space-y-8">
        <h2 id="carta-title" className="text-[1.375rem] font-medium">
          Carta
        </h2>
        {categories.length === 0 ? (
          <p className="text-ink-soft">Todavía no hay categorías. Crea la primera más abajo.</p>
        ) : null}
        {categories.map((category) => (
          <article
            key={category.id}
            aria-labelledby={`cat-${category.id}`}
            className="border-ink/15 space-y-4 rounded-lg border bg-white p-5 sm:p-6"
          >
            <div className="flex flex-wrap items-baseline justify-between gap-3">
              <h3 id={`cat-${category.id}`} className="font-display text-[1.5rem]">
                {category.name}
                {category.active ? null : (
                  <span className="text-ink-soft ml-2 font-sans text-sm">(inactiva)</span>
                )}
              </h3>
              {category.active ? (
                <Link
                  href={serviceCategoryHref(category.slug)}
                  className="text-ink-soft hover:text-bronze text-sm underline underline-offset-4"
                >
                  /servicios/{category.slug}
                </Link>
              ) : null}
            </div>

            {category.services.length === 0 ? (
              <p className="text-ink-soft text-sm">Sin servicios: no se muestra en la web.</p>
            ) : (
              <ul className="divide-ink/10 divide-y">
                {category.services.map((service) => {
                  const team = service.professionals
                    .filter((link) => link.professional.active)
                    .map((link) => link.professional.name);
                  const hidden = !service.active || team.length === 0;
                  return (
                    <li
                      key={service.id}
                      className="flex flex-wrap items-baseline gap-x-4 gap-y-1 py-3"
                    >
                      <Link
                        href={adminServiceHref(service.id)}
                        className="hover:text-bronze font-medium underline-offset-4 hover:underline"
                      >
                        {service.name}
                      </Link>
                      <span className="tabular-nums">
                        {formatPrice(service.priceCents, service.priceFrom)} ·{" "}
                        {formatDuration(service.durationMinutes)}
                      </span>
                      <span className="text-ink-soft text-sm">
                        {team.length > 0 ? team.join(", ") : "Sin profesionales"}
                        {service.featured ? " · Destacado" : ""}
                        {` · ${service._count.appointments} citas`}
                      </span>
                      {hidden ? (
                        <span className="text-error text-sm">
                          {service.active ? "No visible: sin profesionales" : "Inactivo"}
                        </span>
                      ) : null}
                    </li>
                  );
                })}
              </ul>
            )}

            <details className="group">
              <summary className="gold-pill text-pill hover:text-ink w-fit cursor-pointer text-sm font-medium">
                Editar la categoría
              </summary>
              <div className="mt-5 space-y-8">
                <ActionForm
                  action={updateCategoryAction.bind(null, category.id)}
                  submitLabel="Guardar categoría"
                >
                  <CategoryFields idPrefix={`cat-${category.id}`} category={category} />
                </ActionForm>
                {category.services.length === 0 ? (
                  <ActionForm
                    action={deleteCategoryFormAction.bind(null, category.id)}
                    submitLabel="Eliminar la categoría"
                    variant="outline"
                    confirmMessage={`¿Eliminar la categoría «${category.name}»? No se puede deshacer.`}
                  />
                ) : null}
              </div>
            </details>
          </article>
        ))}
      </section>

      <section aria-labelledby="nuevo-servicio-title" className="space-y-6">
        <h2 id="nuevo-servicio-title" className="text-[1.375rem] font-medium">
          Nuevo servicio
        </h2>
        {categories.length === 0 ? (
          <p className="text-ink-soft">Crea antes una categoría.</p>
        ) : (
          <ActionForm action={createServiceAction} submitLabel="Crear servicio">
            <ServiceFormFields
              idPrefix="new-service"
              categories={categories.map(({ id, name, active }) => ({ id, name, active }))}
              professionals={professionals}
            />
          </ActionForm>
        )}
      </section>

      <section aria-labelledby="nueva-categoria-title" className="space-y-6">
        <h2 id="nueva-categoria-title" className="text-[1.375rem] font-medium">
          Nueva categoría
        </h2>
        <ActionForm action={createCategoryAction} submitLabel="Crear categoría">
          <CategoryFields idPrefix="new-category" />
        </ActionForm>
      </section>
    </div>
  );
}

function CategoryFields({
  idPrefix,
  category,
}: {
  idPrefix: string;
  category?: {
    name: string;
    description: string;
    imageKey: string;
    sortOrder: number;
    active: boolean;
  };
}) {
  return (
    <>
      <div className="grid gap-5 sm:grid-cols-[2fr_1fr]">
        <TextField
          id={`${idPrefix}-name`}
          name="name"
          label="Nombre"
          required
          maxLength={60}
          defaultValue={category?.name}
        />
        <NumberField
          id={`${idPrefix}-order`}
          name="sortOrder"
          label="Orden"
          min={0}
          max={999}
          defaultValue={category?.sortOrder ?? 0}
        />
      </div>
      <TextAreaField
        id={`${idPrefix}-description`}
        name="description"
        label="Descripción"
        required
        maxLength={300}
        defaultValue={category?.description}
      />
      <SelectField
        id={`${idPrefix}-image`}
        name="imageKey"
        label="Foto"
        hint="Fotos del registro de imágenes (IMAGE_ASSETS.md)."
        defaultValue={category?.imageKey}
        options={IMAGE_OPTIONS}
      />
      <CheckboxField
        id={`${idPrefix}-active`}
        name="active"
        label="Activa (se ve en la web)"
        defaultChecked={category?.active ?? true}
      />
    </>
  );
}
