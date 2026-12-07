import { CircleCheck } from "lucide-react";

import { ButtonLink, buttonVariants } from "@/components/ui/button";
import { formatDuration, formatPrice } from "@/lib/format";
import type { BookingSummary } from "@/modules/booking/booking-api";
import { formatLocalDateLong } from "@/modules/booking/booking-format";

/** Paso 7: la solicitud queda registrada como pendiente hasta que el salón la confirme. */
export function BookingConfirmation({
  booking,
  email,
  onRestart,
}: {
  booking: BookingSummary;
  email: string;
  onRestart: () => void;
}) {
  const rows: [string, string][] = [
    ["Servicio", booking.serviceName],
    ["Profesional", booking.professionalName],
    ["Fecha", formatLocalDateLong(booking.date)],
    ["Hora", booking.time],
    ["Duración", formatDuration(booking.durationMinutes)],
    ["Precio", formatPrice(booking.priceCents, booking.priceFrom)],
    ["Referencia", booking.reference],
  ];

  return (
    <div className="max-w-2xl">
      <p className="text-bronze flex items-center gap-2 font-medium">
        <CircleCheck aria-hidden="true" className="size-5" />
        Solicitud registrada
      </p>
      <p className="text-lede mt-4">
        Hemos enviado los detalles a <strong className="font-semibold">{email}</strong>. El salón
        revisará la solicitud y te escribirá para confirmarla.
      </p>
      <dl className="border-sand mt-8 border-t">
        {rows.map(([label, value]) => (
          <div
            key={label}
            className="border-sand flex flex-wrap justify-between gap-x-6 border-b py-3"
          >
            <dt className="text-ink-soft">{label}</dt>
            <dd className="text-right first-letter:uppercase">{value}</dd>
          </div>
        ))}
      </dl>
      <p className="text-ink-soft mt-6 text-sm">
        Web de demostración: la solicitud se ha guardado de verdad, pero ningún salón la atenderá.
      </p>
      <div className="mt-8 flex flex-wrap gap-3">
        <ButtonLink href="/">Volver al inicio</ButtonLink>
        <button
          type="button"
          onClick={onRestart}
          className={buttonVariants({ variant: "outline" })}
        >
          Reservar otra cita
        </button>
      </div>
    </div>
  );
}
