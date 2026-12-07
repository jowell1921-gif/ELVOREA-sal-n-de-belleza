"use client";

import Link from "next/link";
import { useState, type ComponentType } from "react";
import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { CircleAlert, CircleCheck, Info, LoaderCircle } from "lucide-react";

import { controlClass, fieldDescribedBy, FormField } from "@/components/ui/form-field";
import { buttonVariants } from "@/components/ui/button";
import { Turnstile, type TurnstileProps } from "@/components/ui/turnstile";
import { routes } from "@/config/routes";
import { turnstileSiteKey } from "@/lib/env";
import type { ContactResponseStatus } from "@/modules/contact/contact-api";
import { submitContactMessage, type ContactSubmitter } from "@/modules/contact/contact-submission";
import {
  contactDefaults,
  contactSchema,
  contactTopics,
  type ContactData,
  type ContactInput,
} from "@/modules/contact/contact-schema";

/** Recordatorio de minimización de datos: el formulario no debe recoger datos de salud. */
const MESSAGE_HINT =
  "Sin datos de salud: para dudas sobre tu piel o tu cuero cabelludo, consulta a un especialista.";

/** Mensaje que ve la persona según la respuesta del servidor (o la falta de verificación). */
type Feedback = ContactResponseStatus | "missingVerification";

const FEEDBACK: Record<Exclude<Feedback, "success">, string> = {
  missingVerification:
    "Estamos comprobando que no eres un robot. Espera un momento y vuelve a pulsar «Enviar mensaje».",
  invalid: "Revisa los datos del formulario y vuelve a intentarlo.",
  rateLimited:
    "Has enviado varios mensajes seguidos. Espera unos minutos antes de volver a intentarlo.",
  verificationFailed:
    "No hemos podido completar la verificación anti-spam. Vuelve a pulsar «Enviar mensaje».",
  error:
    "No se ha podido enviar el mensaje por un problema temporal. Tus datos siguen en el formulario: inténtalo de nuevo en unos minutos.",
};

type ContactFormProps = {
  /** Envío del mensaje. Inyectable en las pruebas; por defecto, la API real. */
  submit?: ContactSubmitter;
  /** Verificación anti-bots. Inyectable en las pruebas; por defecto, Cloudflare Turnstile. */
  captcha?: ComponentType<TurnstileProps>;
};

/**
 * Formulario de contacto. Valida en el navegador con el mismo esquema Zod que el servidor, envía a
 * `POST /api/contact` con el token de Turnstile y muestra un resultado claro para cada caso.
 */
export function ContactForm({
  submit = submitContactMessage,
  captcha: Captcha = Turnstile,
}: ContactFormProps) {
  const [feedback, setFeedback] = useState<Feedback | null>(null);
  const [token, setToken] = useState<string | null>(null);
  const [resetSignal, setResetSignal] = useState(0);
  const {
    register,
    handleSubmit,
    reset,
    formState: { errors, isSubmitting },
  } = useForm<ContactInput, unknown, ContactData>({
    resolver: zodResolver(contactSchema),
    defaultValues: contactDefaults,
    // Valida al salir de cada campo y, tras el primer intento, mientras se corrige.
    mode: "onTouched",
  });

  const onValid = async (data: ContactData) => {
    if (!token) {
      setFeedback("missingVerification");
      return;
    }
    setFeedback(null);
    const status = await submit(data, token);
    setFeedback(status);
    // Cada token de Turnstile sirve una sola vez: se pide uno nuevo tras cualquier envío.
    setResetSignal((value) => value + 1);
    if (status === "success") reset(contactDefaults);
  };

  const describedBy = (id: keyof ContactInput, hint?: string) =>
    fieldDescribedBy(`contacto-${id}`, errors[id]?.message, hint);

  return (
    <form
      noValidate
      onSubmit={handleSubmit(onValid)}
      aria-labelledby="contact-form-title"
      className="space-y-6"
    >
      <h2 id="contact-form-title" className="text-title">
        Escríbenos
      </h2>

      <div className="grid gap-6 sm:grid-cols-2">
        <FormField id="contacto-name" label="Nombre" error={errors.name?.message}>
          <input
            id="contacto-name"
            autoComplete="name"
            aria-invalid={!!errors.name}
            aria-describedby={describedBy("name")}
            className={controlClass(!!errors.name)}
            {...register("name")}
          />
        </FormField>
        <FormField id="contacto-email" label="Correo electrónico" error={errors.email?.message}>
          <input
            id="contacto-email"
            type="email"
            autoComplete="email"
            inputMode="email"
            aria-invalid={!!errors.email}
            aria-describedby={describedBy("email")}
            className={controlClass(!!errors.email)}
            {...register("email")}
          />
        </FormField>
        <FormField id="contacto-phone" label="Teléfono" optional error={errors.phone?.message}>
          <input
            id="contacto-phone"
            type="tel"
            autoComplete="tel"
            inputMode="tel"
            aria-invalid={!!errors.phone}
            aria-describedby={describedBy("phone")}
            className={controlClass(!!errors.phone)}
            {...register("phone")}
          />
        </FormField>
        <FormField id="contacto-topic" label="Motivo" error={errors.topic?.message}>
          <select
            id="contacto-topic"
            aria-invalid={!!errors.topic}
            aria-describedby={describedBy("topic")}
            className={controlClass(!!errors.topic)}
            {...register("topic")}
          >
            {contactTopics.map((topic) => (
              <option key={topic.value} value={topic.value}>
                {topic.label}
              </option>
            ))}
          </select>
        </FormField>
      </div>

      <FormField
        id="contacto-message"
        label="Mensaje"
        error={errors.message?.message}
        hint={MESSAGE_HINT}
      >
        <textarea
          id="contacto-message"
          rows={6}
          aria-invalid={!!errors.message}
          aria-describedby={describedBy("message", MESSAGE_HINT)}
          className={controlClass(!!errors.message)}
          {...register("message")}
        />
      </FormField>

      {/* Campo trampa anti-spam: fuera de la vista y del orden de tabulación. */}
      <div aria-hidden="true" className="absolute -left-[9999px] h-px w-px overflow-hidden">
        <label htmlFor="contacto-website">No rellenes este campo</label>
        <input id="contacto-website" tabIndex={-1} autoComplete="off" {...register("website")} />
      </div>

      <div>
        <div className="flex items-start gap-3">
          <input
            id="contacto-privacy"
            type="checkbox"
            aria-invalid={!!errors.privacy}
            aria-describedby={errors.privacy ? "contacto-privacy-error" : undefined}
            className="accent-ink mt-1 size-5 shrink-0 cursor-pointer"
            {...register("privacy")}
          />
          <label htmlFor="contacto-privacy" className="cursor-pointer text-[0.9375rem]">
            He leído y acepto la{" "}
            <Link
              href={routes.privacy.href}
              className="hover:text-bronze underline underline-offset-4"
            >
              política de privacidad
            </Link>
            . Usaremos tus datos solo para responder a tu mensaje.
          </label>
        </div>
        {errors.privacy ? (
          <p id="contacto-privacy-error" role="alert" className="text-error mt-2 text-sm">
            {errors.privacy.message}
          </p>
        ) : null}
      </div>

      <Captcha siteKey={turnstileSiteKey} onToken={setToken} resetSignal={resetSignal} />

      <p className="text-ink-soft flex gap-2 text-sm">
        <Info aria-hidden="true" className="mt-0.5 size-4 shrink-0" />
        <span>
          Web de demostración: tu mensaje se guarda de verdad y lo recibe el equipo que ha creado
          esta web, no un salón real. Escribe solo lo que quieras compartir.
        </span>
      </p>

      <button type="submit" disabled={isSubmitting} className={buttonVariants()}>
        {isSubmitting ? (
          <>
            <LoaderCircle
              aria-hidden="true"
              className="size-4 animate-spin motion-reduce:animate-none"
            />
            Enviando…
          </>
        ) : (
          "Enviar mensaje"
        )}
      </button>

      <div aria-live="polite">
        {feedback === "success" ? (
          <div className="border-bronze/40 bg-cream-deep flex gap-3 rounded-sm border p-4 text-[0.9375rem]">
            <CircleCheck aria-hidden="true" className="text-bronze mt-0.5 size-5 shrink-0" />
            <p>
              <strong className="font-semibold">Mensaje enviado.</strong> Gracias por escribirnos:
              te responderemos por correo electrónico.
            </p>
          </div>
        ) : feedback ? (
          <div className="border-error/40 text-error flex gap-3 rounded-sm border p-4 text-[0.9375rem]">
            <CircleAlert aria-hidden="true" className="mt-0.5 size-5 shrink-0" />
            <p>{FEEDBACK[feedback]}</p>
          </div>
        ) : null}
      </div>
    </form>
  );
}
