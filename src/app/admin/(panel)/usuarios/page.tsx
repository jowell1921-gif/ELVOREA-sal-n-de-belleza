import type { Metadata } from "next";

import { ActionForm } from "@/components/admin/action-form";
import { CheckboxField, SelectField } from "@/components/admin/fields";
import { getPrisma } from "@/lib/server/db";
import { ROLE_LABELS } from "@/modules/admin/access";
import { requireAdmin } from "@/modules/admin/guard";
import { updateAdminUserAction } from "@/modules/admin/users/user-actions";

export const metadata: Metadata = { title: "Usuarios" };

const ROLE_OPTIONS = [
  { value: "OWNER", label: `${ROLE_LABELS.OWNER}: todo el panel` },
  { value: "STAFF", label: `${ROLE_LABELS.STAFF}: agenda, mensajes y clientes` },
];

/** Usuarios del panel (Fase 8): rol y alta o baja. Solo el propietario. */
export default async function AdminUsersPage() {
  const admin = await requireAdmin("users:manage");
  const users = await getPrisma().adminUser.findMany({
    orderBy: [{ role: "asc" }, { email: "asc" }],
    select: {
      id: true,
      email: true,
      role: true,
      active: true,
      professional: { select: { name: true } },
    },
  });

  return (
    <div className="space-y-10">
      <div className="space-y-3">
        <h1 className="font-display text-[2.5rem] leading-tight">Usuarios</h1>
        <p className="text-ink-soft max-w-2xl">
          Personas con acceso al panel. Las cuentas nuevas se crean desde el servidor con{" "}
          <code>npm run admin:user</code> y siempre entran con contraseña y segundo factor. Un
          usuario desactivado pierde el acceso en su siguiente clic.
        </p>
      </div>

      <ul className="space-y-4">
        {users.map((user) => {
          const self = user.id === admin.id;
          return (
            <li
              key={user.id}
              aria-labelledby={`user-${user.id}`}
              className="border-ink/15 space-y-4 rounded-lg border bg-white p-5 sm:p-6"
            >
              <div className="flex flex-wrap items-baseline gap-x-3 gap-y-1">
                <h2 id={`user-${user.id}`} className="font-medium break-all">
                  {user.email}
                </h2>
                <span className="text-ink-soft text-sm">
                  {ROLE_LABELS[user.role]}
                  {user.professional ? ` · Profesional: ${user.professional.name}` : ""}
                  {user.active ? "" : " · Desactivado"}
                  {self ? " · Tú" : ""}
                </span>
              </div>
              {self ? (
                <p className="text-ink-soft text-sm">
                  No puedes cambiar tu propio rol ni desactivarte.
                </p>
              ) : (
                <ActionForm
                  action={updateAdminUserAction.bind(null, user.id)}
                  submitLabel="Guardar"
                  variant="outline"
                >
                  <div className="grid items-end gap-5 sm:grid-cols-[2fr_1fr]">
                    <SelectField
                      id={`role-${user.id}`}
                      name="role"
                      label="Rol"
                      defaultValue={user.role}
                      options={ROLE_OPTIONS}
                    />
                    <CheckboxField
                      id={`active-${user.id}`}
                      name="active"
                      label="Acceso activo"
                      defaultChecked={user.active}
                      className="pb-3"
                    />
                  </div>
                </ActionForm>
              )}
            </li>
          );
        })}
      </ul>
    </div>
  );
}
