"use client";

import { CircleAlert, LoaderCircle, MailCheck } from "lucide-react";
import { useRouter } from "next/navigation";
import { useState, type ComponentType, type FormEvent } from "react";

import { buttonVariants } from "@/components/ui/button";
import { controlClass, FormField } from "@/components/ui/form-field";
import { Turnstile, type TurnstileProps } from "@/components/ui/turnstile";
import { turnstileSiteKey } from "@/lib/env";
import { cn } from "@/lib/utils";
import { bookingApiClient, type BookingApiClient } from "@/modules/booking/booking-client";
import { customerEmailSchema } from "@/modules/customer-auth/customer-auth-api";

const MESSAGES = {
  missingVerification:
    "Estamos comprobando que no eres un robot. Espera un momento y vuelve a pulsar el botón.",
  invalid: "Escribe un correo electrónico válido.",
  rateLimited: "Demasiados intentos seguidos. Espera un minuto antes de volver a intentarlo.",
  verificationFailed: "No hemos podido completar la verificación anti-spam. Inténtalo de nuevo.",
  error: "Ha habido un problema temporal. Inténtalo de nuevo en unos minutos.",
  wrongCode: "El código no es correcto. Revísalo en el correo y vuelve a escribirlo.",
  expired: "El código ha caducado o se han agotado los intentos. Pide uno nuevo.",
} as const;
type MessageKey = keyof typeof MESSAGES;

export interface AccountLoginProps {
  api?: Pick<BookingApiClient, "requestCode" | "verifyCode">;
  captcha?: ComponentType<TurnstileProps>;
}

/**
 * Acceso a «Mi cuenta» con el mismo código por correo que la reserva (E-016): sin contraseña.
 * Al verificar, el servidor deja la cookie de sesión y la página se vuelve a pintar con la cuenta.
 */
export function AccountLogin({
  api = bookingApiClient,
  captcha: Captcha = Turnstile,
}: AccountLoginProps) {
  const router = useRouter();
  const [email, setEmail] = useState("");
  const [sentTo, setSentTo] = useState<string | null>(null);
  const [code, setCode] = useState("");
  const [token, setToken] = useState<string | null>(null);
  const [resetSignal, setResetSignal] = useState(0);
  const [message, setMessage] = useState<MessageKey | null>(null);
  const [busy, setBusy] = useState(false);

  const feedback = message ? (
    <p
      role="alert"
      className="border-error/40 text-error flex gap-3 rounded-sm border p-4 text-[0.9375rem]"
    >
      <CircleAlert aria-hidden="true" className="mt-0.5 size-5 shrink-0" />
      {MESSAGES[message]}
    </p>
  ) : null;

  const requestCode = async (event: FormEvent) => {
    event.preventDefault();
    setMessage(null);
    const parsed = customerEmailSchema.safeParse(email);
    if (!parsed.success) return setMessage("invalid");
    if (!token) return setMessage("missingVerification");
    setBusy(true);
    try {
      const status = await api.requestCode(parsed.data, token);
      // Cada token de Turnstile vale una sola vez.
      setResetSignal((value) => value + 1);
      setToken(null);
      if (status === "sent") {
        setSentTo(parsed.data);
        setCode("");
      } else {
        setMessage(status);
      }
    } finally {
      setBusy(false);
    }
  };

  const verify = async (event: FormEvent) => {
    event.preventDefault();
    if (!sentTo) return;
    setMessage(null);
    setBusy(true);
    try {
      const status = await api.verifyCode(sentTo, code);
      if (status === "verified") {
        router.refresh();
        return;
      }
      setMessage(status === "invalid" ? "wrongCode" : status);
      setBusy(false);
    } catch {
      setMessage("error");
      setBusy(false);
    }
  };

  const spinner = (
    <LoaderCircle aria-hidden="true" className="size-4 animate-spin motion-reduce:animate-none" />
  );

  if (sentTo) {
    return (
      <form onSubmit={verify} noValidate className="max-w-md space-y-6">
        <div className="flex gap-3">
          <MailCheck aria-hidden="true" className="text-bronze mt-1 size-6 shrink-0" />
          <p>
            Te hemos enviado un código de 6 cifras a{" "}
            <strong className="font-semibold">{sentTo}</strong>. Caduca en 10 minutos.
          </p>
        </div>
        <FormField id="cuenta-code" label="Código de acceso">
          <input
            id="cuenta-code"
            value={code}
            onChange={(event) => setCode(event.target.value)}
            inputMode="numeric"
            autoComplete="one-time-code"
            maxLength={7}
            className={cn(
              controlClass(false),
              "font-display text-center text-[1.75rem] tracking-[0.4em]",
            )}
          />
        </FormField>
        <div aria-live="polite">{feedback}</div>
        <div className="flex flex-wrap items-center gap-4">
          <button
            type="submit"
            disabled={busy || code.replace(/\s/g, "").length !== 6}
            className={buttonVariants()}
          >
            {busy ? spinner : null}
            {busy ? "Entrando…" : "Entrar"}
          </button>
          <button
            type="button"
            onClick={() => {
              setSentTo(null);
              setMessage(null);
            }}
            className="gold-pill text-pill hover:text-ink focus-visible:text-ink text-[0.9375rem] underline underline-offset-4 hover:no-underline"
          >
            Usar otro correo o pedir otro código
          </button>
        </div>
      </form>
    );
  }

  return (
    <form onSubmit={requestCode} noValidate className="max-w-md space-y-6">
      <FormField
        id="cuenta-email"
        label="Correo electrónico"
        hint="El mismo con el que reservas. Te enviaremos un código: no hace falta contraseña."
      >
        <input
          id="cuenta-email"
          type="email"
          value={email}
          onChange={(event) => setEmail(event.target.value)}
          autoComplete="email"
          aria-describedby="cuenta-email-hint"
          className={controlClass(false)}
        />
      </FormField>
      <Captcha siteKey={turnstileSiteKey} onToken={setToken} resetSignal={resetSignal} />
      <div aria-live="polite">{feedback}</div>
      <button type="submit" disabled={busy} className={buttonVariants()}>
        {busy ? spinner : null}
        {busy ? "Enviando el código…" : "Recibir el código"}
      </button>
    </form>
  );
}
