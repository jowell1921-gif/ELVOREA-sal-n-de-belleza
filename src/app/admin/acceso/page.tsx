import { FormMessage } from "@/components/ui/form-message";
import type { Metadata } from "next";
import { redirect } from "next/navigation";

import { AuthCard } from "@/components/admin/auth-card";
import { LoginForm } from "@/components/admin/login-form";
import { getSupabaseConfig } from "@/lib/supabase/config";
import { getAdminAccess } from "@/modules/admin/guard";
import { ADMIN_PATHS } from "@/modules/admin/paths";

export const metadata: Metadata = { title: "Acceso" };

export default async function AdminLoginPage({ searchParams }: PageProps<"/admin/acceso">) {
  if (!getSupabaseConfig()) {
    return (
      <AuthCard title="Panel no configurado">
        <p>
          Faltan las variables de Supabase Auth (NEXT_PUBLIC_SUPABASE_URL y
          NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY). Consulta el README.
        </p>
      </AuthCard>
    );
  }

  const access = await getAdminAccess();
  if (access.kind === "granted") redirect(ADMIN_PATHS.home);
  if (access.kind === "mfa") redirect(ADMIN_PATHS.mfa);

  const { error } = await searchParams;
  return (
    <AuthCard title="Panel del salón" description="Acceso restringido al equipo.">
      {error === "forbidden" ? (
        <div className="mb-5">
          <FormMessage ok={false} message="Tu cuenta no tiene acceso al panel." />
        </div>
      ) : null}
      <LoginForm />
    </AuthCard>
  );
}
