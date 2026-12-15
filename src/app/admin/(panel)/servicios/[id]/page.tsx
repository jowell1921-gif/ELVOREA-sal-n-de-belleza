import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";

import { ActionForm } from "@/components/admin/action-form";
import { ServiceFormFields } from "@/components/admin/service-form-fields";
import { serviceCategoryHref } from "@/config/routes";
import { getPrisma } from "@/lib/server/db";
import { deleteServiceAction, updateServiceAction } from "@/modules/admin/catalog/catalog-actions";
import { createCatalogAdminRepository } from "@/modules/admin/catalog/catalog-admin-repository";
import { idSchema } from "@/modules/admin/catalog/catalog-admin-schemas";
import { requireAdmin } from "@/modules/admin/guard";
import { ADMIN_PATHS } from "@/modules/admin/paths";

export const metadata: Metadata = { title: "Editar servicio" };

/** Ficha de un servicio de la carta (Fase 8). Solo el propietario. */
export default async function AdminServicePage(props: PageProps<"/admin/servicios/[id]">) {
  await requireAdmin("catalog:manage");
  const { id } = await props.params;
  if (!idSchema.safeParse(id).success) notFound();
  const repository = createCatalogAdminRepository(getPrisma());
  const [service, categories, professionals] = await Promise.all([
    repository.getService(id),
    repository.categoryOptions(),
    repository.professionalOptions(),
  ]);
  if (!service) notFound();

  return (
    <div className="space-y-10">
      <div className="space-y-3">
        <Link
          href={ADMIN_PATHS.services}
          className="text-ink-soft hover:text-bronze text-sm underline underline-offset-4"
        >
          Volver a servicios
        </Link>
        <h1 className="font-display text-[2.5rem] leading-tight">{service.name}</h1>
        <p className="text-ink-soft">
          En la web:{" "}
          <Link
            href={`${serviceCategoryHref(service.category.slug)}#${service.slug}`}
            className="hover:text-bronze underline underline-offset-4"
          >
            {service.category.name}
          </Link>
          . {service._count.appointments} citas reservadas, que conservan su precio y su duración.
        </p>
      </div>

      <ActionForm
        action={updateServiceAction.bind(null, service.id)}
        submitLabel="Guardar servicio"
      >
        <ServiceFormFields
          idPrefix="service"
          categories={categories}
          professionals={professionals}
          service={{
            ...service,
            professionalIds: service.professionals.map((link) => link.professionalId),
          }}
        />
      </ActionForm>

      <section aria-labelledby="borrar-title" className="border-ink/15 space-y-3 border-t pt-8">
        <h2 id="borrar-title" className="text-[1.125rem] font-medium">
          Eliminar
        </h2>
        {service._count.appointments > 0 ? (
          <p className="text-ink-soft text-sm">
            Tiene citas, así que no se puede eliminar sin perder el historial. Desmarca «Activo»
            para ocultarlo de la web.
          </p>
        ) : (
          <ActionForm
            action={deleteServiceAction.bind(null, service.id)}
            submitLabel="Eliminar el servicio"
            variant="outline"
            confirmMessage={`¿Eliminar «${service.name}»? No se puede deshacer.`}
          />
        )}
      </section>
    </div>
  );
}
