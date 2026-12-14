"use client";

import { useSearchParams } from "next/navigation";
import { useEffect, useReducer, useRef, useState, type ComponentType } from "react";

import { Turnstile, type TurnstileProps } from "@/components/ui/turnstile";
import { salon } from "@/content/salon";
import { formatDuration, formatPrice } from "@/lib/format";
import { bookingApiClient, type BookingApiClient } from "@/modules/booking/booking-client";
import { catalogIndex, type BookingCatalog } from "@/modules/booking/booking-catalog";
import {
  BOOKING_STEPS,
  initialWizardState,
  wizardReducer,
  type StepNumber,
} from "@/modules/booking/booking-wizard-state";
import { toLocalDate } from "@/modules/booking/zoned-time";

import { BookingConfirmation } from "./booking-confirmation";
import { BookingSummary } from "./booking-summary";
import { ChoiceList } from "./choice-list";
import { DatePicker } from "./date-picker";
import { DetailsStep } from "./details-step";
import { StepProgress } from "./step-progress";
import { TimePicker } from "./time-picker";

const STEP_TITLES: Record<StepNumber, string> = {
  1: "¿Qué te apetece?",
  2: "Elige el servicio",
  3: "¿Con quién?",
  4: "Elige el día",
  5: "Elige la hora",
  6: "Tus datos",
  7: "¡Listo! Tu solicitud está hecha",
};

export interface BookingWizardProps {
  catalog: BookingCatalog;
  /** Inyectables en las pruebas. */
  api?: BookingApiClient;
  captcha?: ComponentType<TurnstileProps>;
}

/**
 * Asistente de reserva en 7 pasos. Lee el servicio y el profesional de la URL (enlaces «Reservar» de
 * la carta y del equipo) para saltar los pasos ya resueltos.
 */
export function BookingWizard({
  catalog,
  api = bookingApiClient,
  captcha = Turnstile,
}: BookingWizardProps) {
  const params = useSearchParams();
  const [state, dispatch] = useReducer(wizardReducer, undefined, () =>
    initialWizardState(
      { service: params.get("servicio"), professional: params.get("profesional") },
      catalogIndex(catalog),
    ),
  );
  // Una clave por intento de reserva: si el envío se repite, el servidor no duplica la cita.
  const [idempotencyKey, setIdempotencyKey] = useState(() => crypto.randomUUID());
  const [bookedEmail, setBookedEmail] = useState("");
  const headingRef = useRef<HTMLHeadingElement>(null);
  const firstRender = useRef(true);

  // Al cambiar de paso, el foco va al título del paso (lectores de pantalla y teclado).
  useEffect(() => {
    if (firstRender.current) {
      firstRender.current = false;
      return;
    }
    headingRef.current?.focus();
    headingRef.current?.scrollIntoView({ block: "nearest" });
  }, [state.step]);

  const [today] = useState(() => toLocalDate(new Date(), salon.timezone));
  const preferred = catalog.professionals.find((person) => person.slug === state.professionalSlug);
  const service = catalog.services.find((entry) => entry.slug === state.serviceSlug);

  // Con un profesional elegido desde su perfil, solo se ofrecen sus servicios (se puede quitar el filtro).
  const offeredServices = catalog.services.filter(
    (entry) => !preferred || entry.professionalSlugs.includes(preferred.slug),
  );
  const offeredCategories = catalog.categories.filter((category) =>
    offeredServices.some((entry) => entry.categorySlug === category.slug),
  );

  const goTo = (step: StepNumber) => dispatch({ type: "goTo", step });

  function renderStep() {
    switch (state.step) {
      case 1:
        return (
          <ChoiceList
            label="Especialidades"
            selectedId={state.categorySlug}
            onChoose={(slug) => dispatch({ type: "category", slug })}
            choices={offeredCategories.map((category) => ({
              id: category.slug,
              title: category.name,
              detail: category.description,
            }))}
          />
        );
      case 2:
        return (
          <ChoiceList
            label="Servicios"
            selectedId={state.serviceSlug}
            onChoose={(slug) => dispatch({ type: "service", slug })}
            choices={offeredServices
              .filter((entry) => entry.categorySlug === state.categorySlug)
              .map((entry) => ({
                id: entry.slug,
                title: entry.name,
                aside: formatPrice(entry.priceCents, entry.priceFrom),
                detail: `${formatDuration(entry.durationMinutes)} · ${entry.description}`,
              }))}
          />
        );
      case 3:
        return service ? (
          <ChoiceList
            label="Profesionales"
            selectedId={
              state.professionalSlug === null
                ? "sin-preferencia"
                : service.professionalSlugs.includes(state.professionalSlug ?? "")
                  ? (state.professionalSlug ?? undefined)
                  : undefined
            }
            onChoose={(id) =>
              dispatch({ type: "professional", slug: id === "sin-preferencia" ? null : id })
            }
            choices={[
              {
                id: "sin-preferencia",
                title: "Sin preferencia",
                detail: "Te asignamos a quien tenga la hora libre. Verás más horas disponibles.",
              },
              ...catalog.professionals
                .filter((person) => service.professionalSlugs.includes(person.slug))
                .map((person) => ({
                  id: person.slug,
                  title: person.name,
                  detail: person.specialty,
                })),
            ]}
          />
        ) : null;
      case 4:
        return service ? (
          <DatePicker
            api={api}
            service={service.slug}
            professional={state.professionalSlug ?? null}
            today={today}
            selected={state.date}
            onChoose={(date) => dispatch({ type: "date", date })}
          />
        ) : null;
      case 5:
        return service && state.date ? (
          <TimePicker
            api={api}
            service={service.slug}
            professional={state.professionalSlug ?? null}
            date={state.date}
            selected={state.time}
            slotTaken={state.notice === "slotTaken"}
            onChoose={(time) => dispatch({ type: "time", time })}
            onChangeDate={() => goTo(4)}
          />
        ) : null;
      case 6:
        return service && state.date && state.time ? (
          <DetailsStep
            api={api}
            captcha={captcha}
            request={{
              serviceSlug: service.slug,
              professionalSlug: state.professionalSlug ?? null,
              date: state.date,
              time: state.time,
              idempotencyKey,
            }}
            onCompleted={(booking, email) => {
              setBookedEmail(email);
              dispatch({ type: "completed", booking });
            }}
            onSlotTaken={() => {
              // La siguiente reserva es otra petición: necesita su propia clave.
              setIdempotencyKey(crypto.randomUUID());
              dispatch({ type: "slotTaken" });
            }}
          />
        ) : null;
      case 7:
        return state.booking ? (
          <BookingConfirmation
            booking={state.booking}
            email={bookedEmail}
            onRestart={() => {
              setIdempotencyKey(crypto.randomUUID());
              dispatch({ type: "restart" });
            }}
          />
        ) : null;
    }
  }

  return (
    <div className="space-y-10">
      <StepProgress step={state.step} onGoTo={goTo} locked={!!state.booking} />

      <div className="grid gap-10 lg:grid-cols-12 lg:gap-12">
        <section aria-labelledby="booking-step-title" className="min-w-0 lg:col-span-8">
          <p className="text-bronze text-sm font-semibold">
            Paso {state.step} · {BOOKING_STEPS[state.step - 1]}
          </p>
          <h2
            id="booking-step-title"
            ref={headingRef}
            tabIndex={-1}
            className="text-title mt-2 outline-none"
          >
            {STEP_TITLES[state.step]}
          </h2>

          {preferred && state.step <= 2 ? (
            <p className="text-ink-soft mt-4">
              Servicios que realiza {preferred.name}.{" "}
              <button
                type="button"
                onClick={() => dispatch({ type: "clearProfessional" })}
                className="text-ink gold-pill text-pill hover:text-ink focus-visible:text-ink underline underline-offset-4 hover:no-underline"
              >
                Ver todos
              </button>
            </p>
          ) : null}

          {/* `key` reinicia la animación de entrada en cada paso. */}
          <div key={state.step} className="motion-rise mt-8">
            {renderStep()}
          </div>

          {state.step > 1 && state.step < 7 ? (
            <button
              type="button"
              onClick={() => goTo((state.step - 1) as StepNumber)}
              className="text-ink-soft gold-pill text-pill hover:text-ink focus-visible:text-ink mt-10 underline underline-offset-4 hover:no-underline"
            >
              Volver al paso anterior
            </button>
          ) : null}
        </section>

        {state.step < 7 ? (
          <div className="lg:col-span-4">
            <div className="lg:sticky lg:top-28">
              <BookingSummary state={state} catalog={catalog} />
            </div>
          </div>
        ) : null}
      </div>
    </div>
  );
}
