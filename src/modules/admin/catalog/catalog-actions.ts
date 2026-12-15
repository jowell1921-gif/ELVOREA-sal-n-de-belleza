"use server";

import { redirect } from "next/navigation";

import { getPrisma } from "@/lib/server/db";

import type { FormActionState } from "../auth-schemas";
import { firstIssue } from "../form-helpers";
import { requireAdmin } from "../guard";
import { ADMIN_PATHS, adminServiceHref } from "../paths";
import { refreshPublicSite } from "../site-refresh";
import { createCatalogAdminRepository } from "./catalog-admin-repository";
import { idSchema, readCategoryForm, readServiceForm } from "./catalog-admin-schemas";

/**
 * Carta del salón (solo el propietario: `catalog:manage`). Cada acción vuelve a comprobar sesión y
 * permiso en el servidor, valida los datos y regenera la web pública (E-030).
 */

const repository = () => createCatalogAdminRepository(getPrisma());

function parseId(id: unknown): string | null {
  const parsed = idSchema.safeParse(id);
  return parsed.success ? parsed.data : null;
}

export async function createCategoryAction(
  _prev: FormActionState,
  formData: FormData,
): Promise<FormActionState> {
  await requireAdmin("catalog:manage");
  const parsed = readCategoryForm(formData);
  if (!parsed.success) return { ok: false, message: firstIssue(parsed.error) };
  await repository().createCategory(parsed.data);
  refreshPublicSite(ADMIN_PATHS.services);
  return {
    ok: true,
    message: "Categoría creada. Aparecerá en la web cuando tenga algún servicio activo.",
  };
}

export async function updateCategoryAction(
  id: string,
  _prev: FormActionState,
  formData: FormData,
): Promise<FormActionState> {
  await requireAdmin("catalog:manage");
  const categoryId = parseId(id);
  if (!categoryId) return { ok: false, message: "Categoría no encontrada." };
  const parsed = readCategoryForm(formData);
  if (!parsed.success) return { ok: false, message: firstIssue(parsed.error) };
  await repository().updateCategory(categoryId, parsed.data);
  refreshPublicSite(ADMIN_PATHS.services);
  return { ok: true, message: "Categoría guardada." };
}

async function deleteCategory(id: string): Promise<FormActionState> {
  await requireAdmin("catalog:manage");
  const categoryId = parseId(id);
  if (!categoryId) return { ok: false, message: "Categoría no encontrada." };
  const result = await repository().deleteCategory(categoryId);
  if (!result.ok) {
    return {
      ok: false,
      message:
        result.reason === "inUse"
          ? "Tiene servicios: desactívala para ocultarla de la web."
          : "Categoría no encontrada.",
    };
  }
  refreshPublicSite(ADMIN_PATHS.services);
  return { ok: true, message: "Categoría eliminada." };
}

export async function createServiceAction(
  _prev: FormActionState,
  formData: FormData,
): Promise<FormActionState> {
  await requireAdmin("catalog:manage");
  const parsed = readServiceForm(formData);
  if (!parsed.success) return { ok: false, message: firstIssue(parsed.error) };
  const created = await repository().createService(parsed.data);
  refreshPublicSite(ADMIN_PATHS.services);
  redirect(adminServiceHref(created.id));
}

export async function updateServiceAction(
  id: string,
  _prev: FormActionState,
  formData: FormData,
): Promise<FormActionState> {
  await requireAdmin("catalog:manage");
  const serviceId = parseId(id);
  if (!serviceId) return { ok: false, message: "Servicio no encontrado." };
  const parsed = readServiceForm(formData);
  if (!parsed.success) return { ok: false, message: firstIssue(parsed.error) };
  await repository().updateService(serviceId, parsed.data);
  refreshPublicSite(ADMIN_PATHS.services, adminServiceHref(serviceId));
  const visible = parsed.data.active && parsed.data.professionalIds.length > 0;
  return {
    ok: true,
    message: visible
      ? "Servicio guardado. Las citas ya reservadas conservan su precio y duración."
      : "Servicio guardado. No se verá en la web hasta que esté activo y tenga algún profesional.",
  };
}

export async function deleteServiceAction(id: string): Promise<FormActionState> {
  await requireAdmin("catalog:manage");
  const serviceId = parseId(id);
  if (!serviceId) return { ok: false, message: "Servicio no encontrado." };
  const result = await repository().deleteService(serviceId);
  if (!result.ok) {
    return {
      ok: false,
      message:
        result.reason === "inUse"
          ? "Tiene citas: desactívalo para ocultarlo y conservar el historial."
          : "Servicio no encontrado.",
    };
  }
  refreshPublicSite(ADMIN_PATHS.services);
  redirect(ADMIN_PATHS.services);
}

export async function deleteCategoryFormAction(id: string): Promise<FormActionState> {
  return deleteCategory(id);
}
