import type { Metadata } from "next";

import { ChangePasswordForm } from "@/components/admin/change-password-form";
import { ROLE_LABELS } from "@/modules/admin/access";
import { requireAdmin } from "@/modules/admin/guard";

export const metadata: Metadata = { title: "Mi cuenta" };

export default async function AdminAccountPage() {
  const admin = await requireAdmin();

  return (
    <div className="space-y-10">
      <h1 className="font-display text-[2.5rem] leading-tight">Mi cuenta</h1>
      <dl className="grid max-w-md gap-x-8 gap-y-3 sm:grid-cols-[auto_1fr]">
        <dt className="text-ink-soft">Correo</dt>
        <dd>{admin.email}</dd>
        <dt className="text-ink-soft">Rol</dt>
        <dd>{ROLE_LABELS[admin.role]}</dd>
      </dl>
      <section aria-labelledby="password-title">
        <h2 id="password-title" className="text-xl font-semibold">
          Cambiar la contraseña
        </h2>
        <div className="mt-4">
          <ChangePasswordForm />
        </div>
      </section>
    </div>
  );
}
