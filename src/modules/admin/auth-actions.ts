"use server";

import { redirect } from "next/navigation";

import { getPrisma } from "@/lib/server/db";
import { reportError } from "@/lib/server/observability";
import { createSupabaseServerClient } from "@/lib/supabase/server";

import {
  changePasswordSchema,
  loginSchema,
  mfaVerifySchema,
  type FormActionState,
} from "./auth-schemas";
import { getSessionClaims, requireAdmin } from "./guard";
import { ADMIN_PATHS } from "./paths";
import { consumeAdminAttempt } from "./rate-limits";

/**
 * Acciones de autenticación del panel. Los mensajes son genéricos a propósito: no revelan si un
 * correo existe ni si una cuenta tiene acceso al panel.
 */

const INVALID_CREDENTIALS =
  "Correo o contraseña incorrectos, o la cuenta no tiene acceso al panel.";
const TOO_MANY_ATTEMPTS = "Demasiados intentos. Espera unos minutos antes de volver a intentarlo.";
const NOT_CONFIGURED = "El acceso al panel todavía no está configurado.";
const SESSION_EXPIRED = "Tu sesión ha caducado. Vuelve a iniciar sesión.";

export async function signInAction(
  _prev: FormActionState,
  formData: FormData,
): Promise<FormActionState> {
  const parsed = loginSchema.safeParse({
    email: formData.get("email"),
    password: formData.get("password"),
  });
  if (!parsed.success) return { ok: false, message: INVALID_CREDENTIALS };

  if (!(await consumeAdminAttempt("login", parsed.data.email))) {
    return { ok: false, message: TOO_MANY_ATTEMPTS };
  }

  const supabase = await createSupabaseServerClient();
  if (!supabase) return { ok: false, message: NOT_CONFIGURED };

  const { data, error } = await supabase.auth.signInWithPassword(parsed.data);
  if (error || !data.user) return { ok: false, message: INVALID_CREDENTIALS };

  // Solo las cuentas dadas de alta y activas en el panel pueden continuar.
  const admin = await getPrisma().adminUser.findUnique({
    where: { id: data.user.id },
    select: { active: true },
  });
  if (!admin?.active) {
    await supabase.auth.signOut();
    return { ok: false, message: INVALID_CREDENTIALS };
  }

  redirect(ADMIN_PATHS.mfa);
}

/** Datos para dar de alta la app de autenticación (código QR y clave para escribir a mano). */
export type MfaEnrollment =
  { factorId: string; qrCode: string; secret: string } | { error: string };

/**
 * Inicia el alta del segundo factor (TOTP). Borra antes las altas sin terminar, para que un intento
 * abandonado no bloquee uno nuevo.
 */
export async function startMfaEnrollmentAction(): Promise<MfaEnrollment> {
  const claims = await getSessionClaims();
  const supabase = await createSupabaseServerClient();
  if (!claims || !supabase) return { error: SESSION_EXPIRED };

  const { data: factors } = await supabase.auth.mfa.listFactors();
  if (factors?.totp.some((factor) => factor.status === "verified")) {
    return { error: "Ya tienes una app de autenticación configurada." };
  }
  for (const factor of factors?.all ?? []) {
    if (factor.factor_type === "totp" && factor.status === "unverified") {
      await supabase.auth.mfa.unenroll({ factorId: factor.id });
    }
  }

  const { data, error } = await supabase.auth.mfa.enroll({
    factorType: "totp",
    friendlyName: "Panel ELVOREA",
    issuer: "ELVOREA",
  });
  if (error || !data) {
    reportError(error ?? new Error("Alta MFA sin datos"), { step: "admin.mfaEnroll" });
    return { error: "No se ha podido iniciar la configuración. Inténtalo de nuevo." };
  }
  return { factorId: data.id, qrCode: data.totp.qr_code, secret: data.totp.secret };
}

/** Verifica un código del segundo factor (alta o acceso) y eleva la sesión a «aal2». */
export async function verifyMfaAction(
  _prev: FormActionState,
  formData: FormData,
): Promise<FormActionState> {
  const parsed = mfaVerifySchema.safeParse({
    factorId: formData.get("factorId"),
    code: formData.get("code"),
  });
  if (!parsed.success) return { ok: false, message: "Escribe el código de 6 dígitos." };

  const claims = await getSessionClaims();
  if (!(await consumeAdminAttempt("mfa", claims?.sub))) {
    return { ok: false, message: TOO_MANY_ATTEMPTS };
  }

  const supabase = await createSupabaseServerClient();
  if (!supabase || !claims) return { ok: false, message: SESSION_EXPIRED };

  const { error } = await supabase.auth.mfa.challengeAndVerify(parsed.data);
  if (error) {
    return { ok: false, message: "Código incorrecto o caducado. Prueba con el código actual." };
  }

  redirect(ADMIN_PATHS.home);
}

export async function signOutAction(): Promise<void> {
  const supabase = await createSupabaseServerClient();
  await supabase?.auth.signOut();
  redirect(ADMIN_PATHS.login);
}

/** Cambio de contraseña (exige la sesión completa, con segundo factor). */
export async function changePasswordAction(
  _prev: FormActionState,
  formData: FormData,
): Promise<FormActionState> {
  await requireAdmin();
  const parsed = changePasswordSchema.safeParse({
    password: formData.get("password"),
    confirmation: formData.get("confirmation"),
  });
  if (!parsed.success) {
    return {
      ok: false,
      message: "La contraseña debe tener al menos 12 caracteres y coincidir en los dos campos.",
    };
  }
  const supabase = await createSupabaseServerClient();
  if (!supabase) return { ok: false, message: NOT_CONFIGURED };

  const { error } = await supabase.auth.updateUser({ password: parsed.data.password });
  if (error) {
    return {
      ok: false,
      message:
        error.code === "same_password"
          ? "La nueva contraseña debe ser distinta de la actual."
          : error.code === "weak_password"
            ? "Esa contraseña es demasiado débil o aparece en filtraciones conocidas. Elige otra."
            : "No se ha podido cambiar la contraseña. Inténtalo de nuevo.",
    };
  }
  return { ok: true, message: "Contraseña actualizada." };
}
