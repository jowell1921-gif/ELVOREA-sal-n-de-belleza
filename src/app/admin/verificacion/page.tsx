import type { Metadata } from "next";
import { redirect } from "next/navigation";

import { AuthCard } from "@/components/admin/auth-card";
import { MfaEnrollPanel, MfaVerifyForm, SignOutButton } from "@/components/admin/mfa-forms";
import { createSupabaseServerClient } from "@/lib/supabase/server";
import { getAdminAccess } from "@/modules/admin/guard";
import { ADMIN_PATHS } from "@/modules/admin/paths";

export const metadata: Metadata = { title: "Verificación en dos pasos" };

/**
 * Segundo factor: si la cuenta ya tiene una app de autenticación verificada, pide el código; si no,
 * guía el alta. Sin este paso la sesión no alcanza el nivel «aal2» y no puede ver datos.
 */
export default async function AdminMfaPage() {
  const access = await getAdminAccess();
  if (access.kind === "login") redirect(ADMIN_PATHS.login);
  if (access.kind !== "mfa") redirect(ADMIN_PATHS.home);

  const supabase = await createSupabaseServerClient();
  const { data } = (await supabase?.auth.mfa.listFactors()) ?? { data: null };
  const verified = data?.totp.find((factor) => factor.status === "verified");

  return (
    <AuthCard
      title="Verificación en dos pasos"
      description={
        verified
          ? "Escribe el código de 6 dígitos de tu app de autenticación."
          : "Protege tu cuenta con una app de autenticación."
      }
    >
      {verified ? <MfaVerifyForm factorId={verified.id} /> : <MfaEnrollPanel />}
      <SignOutButton className="mt-4 w-full" />
    </AuthCard>
  );
}
