"use client";

import { QrCode } from "lucide-react";
import { useActionState, useState, useTransition } from "react";

import { buttonVariants } from "@/components/ui/button";
import { controlClass } from "@/components/ui/form-field";
import { cn } from "@/lib/utils";
import {
  signOutAction,
  startMfaEnrollmentAction,
  verifyMfaAction,
  type MfaEnrollment,
} from "@/modules/admin/auth-actions";

import { FormMessage } from "@/components/ui/form-message";
import { SubmitButton } from "@/components/ui/submit-button";

/** Código de 6 dígitos de la app de autenticación. */
export function MfaVerifyForm({ factorId }: { factorId: string }) {
  const [state, action, pending] = useActionState(verifyMfaAction, null);

  return (
    <form action={action} className="space-y-5">
      <input type="hidden" name="factorId" value={factorId} />
      <div className="flex flex-col gap-2">
        <label htmlFor="mfa-code" className="text-[0.9375rem] font-medium">
          Código de verificación
        </label>
        <input
          id="mfa-code"
          name="code"
          inputMode="numeric"
          autoComplete="one-time-code"
          pattern="[0-9 ]{6,7}"
          maxLength={7}
          placeholder="123456"
          required
          autoFocus
          className={cn(controlClass(false), "text-lg tracking-[0.3em] tabular-nums")}
        />
      </div>
      {state ? <FormMessage ok={state.ok} message={state.message} /> : null}
      <SubmitButton pending={pending} className="w-full">
        Verificar
      </SubmitButton>
    </form>
  );
}

/** Alta de la app de autenticación: muestra el QR y la clave, y pide el primer código. */
export function MfaEnrollPanel() {
  const [enrollment, setEnrollment] = useState<MfaEnrollment | null>(null);
  const [pending, startTransition] = useTransition();

  if (enrollment && "factorId" in enrollment) {
    return (
      <div className="space-y-6">
        <ol className="text-ink-soft list-decimal space-y-1 pl-5">
          <li>Abre tu app de autenticación (Google Authenticator, Microsoft Authenticator…).</li>
          <li>Escanea el código QR o escribe la clave a mano.</li>
          <li>Escribe el código de 6 dígitos que muestra la app.</li>
        </ol>
        <div className="border-ink/15 mx-auto w-fit rounded-sm border bg-white p-3">
          {/* SVG generado por Supabase (data URI): next/image no aporta nada aquí. */}
          {/* eslint-disable-next-line @next/next/no-img-element */}
          <img
            src={enrollment.qrCode}
            alt="Código QR para la app de autenticación"
            width={200}
            height={200}
          />
        </div>
        <p className="text-sm">
          Clave manual:{" "}
          <code className="bg-cream-deep rounded-sm px-2 py-1 text-xs break-all">
            {enrollment.secret}
          </code>
        </p>
        <MfaVerifyForm factorId={enrollment.factorId} />
      </div>
    );
  }

  return (
    <div className="space-y-4">
      <p>
        El panel exige un segundo paso de verificación. Configura una app de autenticación: solo
        tendrás que hacerlo una vez.
      </p>
      {enrollment && "error" in enrollment ? (
        <FormMessage ok={false} message={enrollment.error} />
      ) : null}
      <button
        type="button"
        disabled={pending}
        className={cn(buttonVariants({ size: "sm" }), "w-full")}
        onClick={() => startTransition(async () => setEnrollment(await startMfaEnrollmentAction()))}
      >
        <QrCode aria-hidden="true" className="size-4" />
        Configurar app de autenticación
      </button>
    </div>
  );
}

export function SignOutButton({ className }: { className?: string }) {
  return (
    <form action={signOutAction}>
      <button
        type="submit"
        className={cn(
          "hover:text-bronze min-h-10 px-2 text-sm underline-offset-4 hover:underline",
          className,
        )}
      >
        Cerrar sesión
      </button>
    </form>
  );
}
