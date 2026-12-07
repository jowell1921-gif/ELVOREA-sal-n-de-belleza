import { formatDuration, formatPrice } from "@/lib/format";
import type { BookingCatalog } from "@/modules/booking/booking-catalog";
import { formatLocalDateLong } from "@/modules/booking/booking-format";
import type { WizardState } from "@/modules/booking/booking-wizard-state";

/** Resumen de la cita que se va completando paso a paso (columna lateral en escritorio). */
export function BookingSummary({
  state,
  catalog,
}: {
  state: WizardState;
  catalog: BookingCatalog;
}) {
  const category = catalog.categories.find((entry) => entry.slug === state.categorySlug);
  const service = catalog.services.find((entry) => entry.slug === state.serviceSlug);
  const professional = catalog.professionals.find((entry) => entry.slug === state.professionalSlug);

  const rows: [string, string | undefined][] = [
    ["Especialidad", category?.name],
    ["Servicio", service?.name],
    [
      "Profesional",
      state.step > 3 || state.professionalSlug !== undefined
        ? (professional?.name ?? (state.professionalSlug === null ? "Sin preferencia" : undefined))
        : undefined,
    ],
    ["Fecha", state.date ? formatLocalDateLong(state.date) : undefined],
    ["Hora", state.time],
  ];

  return (
    <aside aria-labelledby="booking-summary-title" className="bg-white p-6 sm:p-8">
      <h2 id="booking-summary-title" className="font-display text-[1.75rem] leading-none">
        Tu cita
      </h2>
      <dl className="mt-6 space-y-4">
        {rows.map(([label, value]) => (
          <div key={label}>
            <dt className="text-ink-soft text-sm">{label}</dt>
            <dd className={value ? "text-ink" : "text-ink-soft/70"}>{value ?? "—"}</dd>
          </div>
        ))}
      </dl>
      {service ? (
        <p className="border-sand mt-6 flex justify-between gap-4 border-t pt-4 tabular-nums">
          <span>{formatDuration(service.durationMinutes)}</span>
          <span>{formatPrice(service.priceCents, service.priceFrom)}</span>
        </p>
      ) : null}
    </aside>
  );
}
