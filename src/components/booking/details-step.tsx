"use client";

import { zodResolver } from "@hookform/resolvers/zod";
import { CircleAlert, Info, LoaderCircle, MailCheck } from "lucide-react";
import Link from "next/link";
import { useEffect, useState, type ComponentType } from "react";
import { useForm } from "react-hook-form";

import { buttonVariants } from "@/components/ui/button";
import { controlClass, fieldDescribedBy, FormField } from "@/components/ui/form-field";
import type { TurnstileProps } from "@/components/ui/turnstile";
import { routes } from "@/config/routes";
import { turnstileSiteKey } from "@/lib/env";
import { cn } from "@/lib/utils";
import {
  customerDetailsDefaults,
  customerDetailsSchema,
  type BookingStatus,
  type BookingSummary,
  type CustomerDetails,
  type CustomerDetailsInput,
} from "@/modules/booking/booking-api";
import type { BookingApiClient } from "@/modules/booking/booking-client";
import type {
  CustomerSessionView,
  RequestCodeStatus,
  VerifyCodeStatus,
} from "@/modules/customer-auth/customer-auth-api";

/** Mensajes para cada respuesta del servidor que no es un éxito. */
const MESSAGES = {
  missingVerification:
    "Estamos comprobando que no eres un robot. Espera un momento y vuelve a pulsar el botón.",
  invalid: "Revisa los datos y vuelve a intentarlo.",
  rateLimited: "Demasiados intentos seguidos. Espera un minuto antes de volver a intentarlo.",
  verificationFailed: "No hemos podido completar la verificación anti-spam. Inténtalo de nuevo.",
  error:
    "Ha habido un problema temporal. Tus datos siguen aquí: inténtalo de nuevo en unos minutos.",
  wrongCode: "El código no es correcto. Revísalo en el correo y vuelve a escribirlo.",
  expired: "El código ha caducado o se han agotado los intentos. Pide uno nuevo.",
  unauthenticated:
    "Tu sesión ha caducado. Vuelve a pulsar «Continuar» y te enviaremos un código nuevo.",
  customerOverlap: "Ya tienes otra cita a esa hora. Elige otra hora o revisa tus reservas.",
  limitReached:
    "Ya tienes 3 citas pendientes o confirmadas. Para reservar otra, espera a que pase alguna o escríbenos.",
  unavailable: "Este servicio ya no se puede reservar online. Escríbenos y te ayudamos.",
} as const;

type MessageKey = keyof typeof MESSAGES;

type Phase =
  | { kind: "loading" }
  | { kind: "form"; session: CustomerSessionView }
  | { kind: "code"; session: CustomerSessionView; data: CustomerDetails };

export interface DetailsStepProps {
  api: BookingApiClient;
  captcha: ComponentType<TurnstileProps>;
  request: {
    serviceSlug: string;
    professionalSlug: string | null;
    date: string;
    time: string;
    idempotencyKey: string;
  };
  onCompleted: (booking: BookingSummary, email: string) => void;
  onSlotTaken: () => void;
}

/**
 * Paso 6. Datos de la persona y, si su correo aún no está verificado en este navegador, código de
 * acceso por correo (E-016). Con el correo verificado, se crea la cita.
 */
export function DetailsStep({
  api,
  captcha: Captcha,
  request,
  onCompleted,
  onSlotTaken,
}: DetailsStepProps) {
  const [phase, setPhase] = useState<Phase>({ kind: "loading" });
  const [message, setMessage] = useState<MessageKey | null>(null);
  const [token, setToken] = useState<string | null>(null);
  const [resetSignal, setResetSignal] = useState(0);
  const [code, setCode] = useState("");
  const [busy, setBusy] = useState(false);

  const {
    register,
    handleSubmit,
    reset,
    getValues,
    formState: { errors },
  } = useForm<CustomerDetailsInput, unknown, CustomerDetails>({
    resolver: zodResolver(customerDetailsSchema),
    defaultValues: customerDetailsDefaults,
    mode: "onTouched",
  });

  // Si el correo ya está verificado en este navegador, se rellenan sus datos.
  useEffect(() => {
    let active = true;
    void api.session().then((session) => {
      if (!active) return;
      if (session.authenticated) {
        reset({
          ...getValues(),
          email: session.email ?? "",
          ...(session.profile ?? {}),
        });
      }
      setPhase({ kind: "form", session });
    });
    return () => {
      active = false;
    };
  }, [api, reset, getValues]);

  const consumeToken = () => {
    // Cada token de Turnstile vale una sola vez.
    setResetSignal((value) => value + 1);
    setToken(null);
  };

  async function book(data: CustomerDetails) {
    // El correo no se envía: el servidor usa el de la sesión verificada.
    const { firstName, lastName, phone, notes, privacy } = data;
    const response = await api.createBooking({
      firstName,
      lastName,
      phone,
      notes,
      privacy,
      ...request,
    });
    const status: BookingStatus = response.status;
    if (status === "created" && response.booking) {
      onCompleted(response.booking, data.email);
      return;
    }
    if (status === "slotTaken") {
      onSlotTaken();
      return;
    }
    if (status === "unauthenticated") {
      setPhase({ kind: "form", session: { authenticated: false } });
    }
    setMessage(status === "created" ? "error" : status);
  }

  async function sendCode(data: CustomerDetails, session: CustomerSessionView) {
    if (!token) {
      setMessage("missingVerification");
      return;
    }
    const status: RequestCodeStatus = await api.requestCode(data.email, token);
    consumeToken();
    if (status === "sent") {
      setCode("");
      setPhase({ kind: "code", session, data });
    } else {
      setMessage(status);
    }
  }

  const onSubmitDetails = async (data: CustomerDetails) => {
    if (phase.kind !== "form") return;
    setBusy(true);
    setMessage(null);
    try {
      if (phase.session.authenticated && phase.session.email === data.email) await book(data);
      else await sendCode(data, phase.session);
    } finally {
      setBusy(false);
    }
  };

  const onSubmitCode = async (event: React.FormEvent) => {
    event.preventDefault();
    if (phase.kind !== "code") return;
    setBusy(true);
    setMessage(null);
    try {
      const status: VerifyCodeStatus = await api.verifyCode(phase.data.email, code);
      if (status === "verified") await book(phase.data);
      else setMessage(status === "invalid" ? "wrongCode" : status);
    } finally {
      setBusy(false);
    }
  };

  const signOut = async () => {
    await api.signOut();
    reset(customerDetailsDefaults);
    setMessage(null);
    setPhase({ kind: "form", session: { authenticated: false } });
  };

  const describedBy = (id: keyof CustomerDetailsInput) =>
    fieldDescribedBy(`reserva-${id}`, errors[id]?.message);

  if (phase.kind === "loading") {
    return (
      <p className="text-ink-soft flex items-center gap-2" aria-live="polite">
        <LoaderCircle
          aria-hidden="true"
          className="size-4 animate-spin motion-reduce:animate-none"
        />
        Preparando el formulario…
      </p>
    );
  }

  const verifiedEmail = phase.session.authenticated ? phase.session.email : undefined;
  const feedback = message ? (
    <p
      role="alert"
      className="border-error/40 text-error flex gap-3 rounded-sm border p-4 text-[0.9375rem]"
    >
      <CircleAlert aria-hidden="true" className="mt-0.5 size-5 shrink-0" />
      {MESSAGES[message]}
    </p>
  ) : null;

  if (phase.kind === "code") {
    return (
      <form onSubmit={onSubmitCode} noValidate className="max-w-md space-y-6">
        <div className="flex gap-3">
          <MailCheck aria-hidden="true" className="text-bronze mt-1 size-6 shrink-0" />
          <p>
            Te hemos enviado un código de 6 cifras a{" "}
            <strong className="font-semibold">{phase.data.email}</strong>. Escríbelo para confirmar
            que el correo es tuyo y terminar la reserva. Caduca en 10 minutos.
          </p>
        </div>
        <FormField id="reserva-code" label="Código de acceso">
          <input
            id="reserva-code"
            value={code}
            onChange={(event) => setCode(event.target.value)}
            inputMode="numeric"
            autoComplete="one-time-code"
            maxLength={7}
            aria-describedby={message ? "reserva-code-feedback" : undefined}
            className={cn(
              controlClass(false),
              "font-display text-center text-[1.75rem] tracking-[0.4em]",
            )}
          />
        </FormField>
        <div id="reserva-code-feedback" aria-live="polite">
          {feedback}
        </div>
        <button
          type="submit"
          disabled={busy || code.replace(/\s/g, "").length !== 6}
          className={buttonVariants()}
        >
          {busy ? (
            <>
              <LoaderCircle
                aria-hidden="true"
                className="size-4 animate-spin motion-reduce:animate-none"
              />
              Confirmando…
            </>
          ) : (
            "Confirmar la reserva"
          )}
        </button>
        <div className="border-sand space-y-4 border-t pt-6 text-[0.9375rem]">
          <p className="text-ink-soft">
            ¿No te ha llegado? Revisa la carpeta de spam o pide otro (espera un minuto entre
            envíos).
          </p>
          <Captcha siteKey={turnstileSiteKey} onToken={setToken} resetSignal={resetSignal} />
          <div className="flex flex-wrap gap-x-6 gap-y-2">
            <button
              type="button"
              disabled={busy}
              onClick={() => void sendCode(phase.data, phase.session)}
              className="gold-pill text-pill hover:text-ink focus-visible:text-ink underline underline-offset-4 hover:no-underline disabled:opacity-50"
            >
              Enviar otro código
            </button>
            <button
              type="button"
              onClick={() => {
                setMessage(null);
                setPhase({ kind: "form", session: phase.session });
              }}
              className="gold-pill text-pill hover:text-ink focus-visible:text-ink underline underline-offset-4 hover:no-underline"
            >
              Cambiar el correo o los datos
            </button>
          </div>
        </div>
      </form>
    );
  }

  return (
    <form
      noValidate
      onSubmit={handleSubmit(onSubmitDetails)}
      className="space-y-6"
      aria-label="Tus datos"
    >
      {verifiedEmail ? (
        <p className="bg-white p-4 text-[0.9375rem]">
          Reservas con el correo verificado{" "}
          <strong className="font-semibold">{verifiedEmail}</strong>.{" "}
          <button
            type="button"
            onClick={() => void signOut()}
            className="gold-pill text-pill hover:text-ink focus-visible:text-ink underline underline-offset-4 hover:no-underline"
          >
            Usar otro correo
          </button>
        </p>
      ) : null}

      <div className="grid gap-6 sm:grid-cols-2">
        <FormField id="reserva-firstName" label="Nombre" error={errors.firstName?.message}>
          <input
            id="reserva-firstName"
            autoComplete="given-name"
            aria-invalid={!!errors.firstName}
            aria-describedby={describedBy("firstName")}
            className={controlClass(!!errors.firstName)}
            {...register("firstName")}
          />
        </FormField>
        <FormField id="reserva-lastName" label="Apellidos" error={errors.lastName?.message}>
          <input
            id="reserva-lastName"
            autoComplete="family-name"
            aria-invalid={!!errors.lastName}
            aria-describedby={describedBy("lastName")}
            className={controlClass(!!errors.lastName)}
            {...register("lastName")}
          />
        </FormField>
        <FormField id="reserva-email" label="Correo electrónico" error={errors.email?.message}>
          <input
            id="reserva-email"
            type="email"
            autoComplete="email"
            inputMode="email"
            readOnly={!!verifiedEmail}
            aria-invalid={!!errors.email}
            aria-describedby={describedBy("email")}
            className={cn(controlClass(!!errors.email), verifiedEmail && "bg-cream-deep")}
            {...register("email")}
          />
        </FormField>
        <FormField id="reserva-phone" label="Teléfono" error={errors.phone?.message}>
          <input
            id="reserva-phone"
            type="tel"
            autoComplete="tel"
            inputMode="tel"
            aria-invalid={!!errors.phone}
            aria-describedby={describedBy("phone")}
            className={controlClass(!!errors.phone)}
            {...register("phone")}
          />
        </FormField>
      </div>

      <FormField
        id="reserva-notes"
        label="Observaciones"
        optional
        error={errors.notes?.message}
        hint="Por ejemplo, el largo de tu pelo. Sin datos de salud."
      >
        <textarea
          id="reserva-notes"
          rows={3}
          aria-invalid={!!errors.notes}
          aria-describedby={fieldDescribedBy("reserva-notes", errors.notes?.message, "hint")}
          className={controlClass(!!errors.notes)}
          {...register("notes")}
        />
      </FormField>

      <div>
        <div className="flex items-start gap-3">
          <input
            id="reserva-privacy"
            type="checkbox"
            aria-invalid={!!errors.privacy}
            aria-describedby={errors.privacy ? "reserva-privacy-error" : undefined}
            className="accent-ink mt-1 size-5 shrink-0 cursor-pointer"
            {...register("privacy")}
          />
          <label htmlFor="reserva-privacy" className="cursor-pointer text-[0.9375rem]">
            He leído y acepto la{" "}
            <Link
              href={routes.privacy.href}
              className="hover:text-bronze underline underline-offset-4"
            >
              política de privacidad
            </Link>
            . Usaremos tus datos para gestionar la cita y avisarte por correo.
          </label>
        </div>
        {errors.privacy ? (
          <p id="reserva-privacy-error" role="alert" className="text-error mt-2 text-sm">
            {errors.privacy.message}
          </p>
        ) : null}
      </div>

      {verifiedEmail ? null : (
        <>
          <Captcha siteKey={turnstileSiteKey} onToken={setToken} resetSignal={resetSignal} />
          <p className="text-ink-soft flex gap-2 text-sm">
            <Info aria-hidden="true" className="mt-0.5 size-4 shrink-0" />
            <span>
              Para confirmar que el correo es tuyo te enviaremos un código de 6 cifras. No hace
              falta contraseña.
            </span>
          </p>
        </>
      )}

      <p className="text-ink-soft flex gap-2 text-sm">
        <Info aria-hidden="true" className="mt-0.5 size-4 shrink-0" />
        <span>
          Web de demostración: la cita se guarda de verdad, pero ningún salón la atenderá.
        </span>
      </p>

      <div aria-live="polite">{feedback}</div>

      <button type="submit" disabled={busy} className={buttonVariants()}>
        {busy ? (
          <>
            <LoaderCircle
              aria-hidden="true"
              className="size-4 animate-spin motion-reduce:animate-none"
            />
            {verifiedEmail ? "Reservando…" : "Enviando el código…"}
          </>
        ) : verifiedEmail ? (
          "Confirmar la reserva"
        ) : (
          "Continuar"
        )}
      </button>
    </form>
  );
}
