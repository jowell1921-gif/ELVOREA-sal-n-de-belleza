"use client";

import { ChevronLeft, ChevronRight, LoaderCircle } from "lucide-react";
import { useEffect, useState } from "react";

import { cn } from "@/lib/utils";
import type { AvailabilityResponse } from "@/modules/booking/booking-api";
import type { BookingApiClient } from "@/modules/booking/booking-client";
import { formatLocalDateLong, formatMonth } from "@/modules/booking/booking-format";
import { addDays, isoWeekday, parseLocalDate, type LocalDate } from "@/modules/booking/zoned-time";

const WEEKDAYS = [
  ["L", "lunes"],
  ["M", "martes"],
  ["X", "miércoles"],
  ["J", "jueves"],
  ["V", "viernes"],
  ["S", "sábado"],
  ["D", "domingo"],
] as const;

function monthStart(date: LocalDate): LocalDate {
  return `${date.slice(0, 7)}-01`;
}

function shiftMonth(month: LocalDate, delta: number): LocalDate {
  const { year, month: m } = parseLocalDate(month);
  const shifted = new Date(Date.UTC(year, m - 1 + delta, 1));
  return shifted.toISOString().slice(0, 10);
}

function daysInMonth(month: LocalDate): number {
  const { year, month: m } = parseLocalDate(month);
  return new Date(Date.UTC(year, m, 0)).getUTCDate();
}

type Loaded = Extract<AvailabilityResponse, { status: "ok" }>;

/**
 * Calendario mensual con la disponibilidad real: solo se pueden elegir los días con alguna hora
 * libre. Cada mes se consulta al servidor al mostrarlo.
 */
export function DatePicker({
  api,
  service,
  professional,
  today,
  selected,
  onChoose,
}: {
  api: BookingApiClient;
  service: string;
  professional: string | null;
  /** Fecha de hoy en la zona del salón. */
  today: LocalDate;
  selected?: LocalDate;
  onChoose: (date: LocalDate) => void;
}) {
  const [month, setMonth] = useState(() => monthStart(selected ?? today));
  const [result, setResult] = useState<{ key: string; data: AvailabilityResponse } | null>(null);
  const [attempt, setAttempt] = useState(0);
  const key = `${service}|${professional ?? ""}|${month}|${attempt}`;

  useEffect(() => {
    let active = true;
    void api
      .availability({ service, professional, from: month, days: daysInMonth(month) })
      .then((data) => {
        if (active) setResult({ key, data });
      });
    return () => {
      active = false;
    };
  }, [api, service, professional, month, key]);

  const data = result?.key === key ? result.data : null;
  const loaded: Loaded | null = data?.status === "ok" ? data : null;
  const firstMonth = monthStart(today);
  const lastMonth = loaded ? monthStart(loaded.window.last) : null;
  const total = daysInMonth(month);
  const leadingBlanks = isoWeekday(month) - 1;
  const availableCount = loaded
    ? Object.values(loaded.days).filter((times) => times.length > 0).length
    : 0;

  return (
    <div>
      <div className="flex items-center justify-between gap-4">
        <p
          className="font-display text-[1.75rem] leading-none first-letter:uppercase"
          aria-live="polite"
        >
          {formatMonth(month)}
        </p>
        <div className="flex gap-2">
          <button
            type="button"
            onClick={() => setMonth(shiftMonth(month, -1))}
            disabled={month <= firstMonth}
            aria-label="Mes anterior"
            className="border-ink/30 hover:border-ink grid size-11 place-items-center rounded-full border transition-colors disabled:opacity-30"
          >
            <ChevronLeft aria-hidden="true" className="size-5" />
          </button>
          <button
            type="button"
            onClick={() => setMonth(shiftMonth(month, 1))}
            disabled={lastMonth !== null && month >= lastMonth}
            aria-label="Mes siguiente"
            className="border-ink/30 hover:border-ink grid size-11 place-items-center rounded-full border transition-colors disabled:opacity-30"
          >
            <ChevronRight aria-hidden="true" className="size-5" />
          </button>
        </div>
      </div>

      <div className="mt-6" aria-busy={!data}>
        <div className="text-ink-soft grid grid-cols-7 text-center text-sm" aria-hidden="true">
          {WEEKDAYS.map(([short]) => (
            <span key={short} className="py-2">
              {short}
            </span>
          ))}
        </div>
        <ul aria-label={`Días de ${formatMonth(month)}`} className="grid grid-cols-7 gap-1">
          {Array.from({ length: leadingBlanks }, (_, index) => (
            <li key={`blank-${index}`} aria-hidden="true" />
          ))}
          {Array.from({ length: total }, (_, index) => {
            const date = addDays(month, index);
            const times = loaded?.days[date] ?? [];
            const available = times.length > 0;
            const isSelected = date === selected;
            return (
              <li key={date}>
                <button
                  type="button"
                  disabled={!available}
                  aria-pressed={isSelected}
                  aria-label={`${formatLocalDateLong(date)}${available ? `, ${times.length} ${times.length === 1 ? "hora libre" : "horas libres"}` : ", sin horas libres"}`}
                  onClick={() => onChoose(date)}
                  className={cn(
                    "aspect-square w-full rounded-full text-base tabular-nums transition-colors duration-200",
                    isSelected
                      ? "bg-ink text-cream"
                      : available
                        ? "hover:bg-ink hover:text-cream bg-white"
                        : "text-ink-soft/50 line-through decoration-1",
                    date === today && !isSelected && "ring-bronze ring-1",
                  )}
                >
                  {index + 1}
                </button>
              </li>
            );
          })}
        </ul>
      </div>

      <div className="mt-5 min-h-6 text-[0.9375rem]" aria-live="polite">
        {!data ? (
          <p className="text-ink-soft flex items-center gap-2">
            <LoaderCircle
              aria-hidden="true"
              className="size-4 animate-spin motion-reduce:animate-none"
            />
            Consultando la agenda…
          </p>
        ) : data.status !== "ok" ? (
          <p className="text-error">
            {data.status === "rateLimited"
              ? "Demasiadas consultas seguidas. Espera un momento antes de reintentar."
              : "No hemos podido consultar la agenda. Comprueba tu conexión."}{" "}
            <button
              type="button"
              onClick={() => setAttempt((value) => value + 1)}
              className="text-ink gold-pill text-pill hover:text-ink focus-visible:text-ink underline underline-offset-4 hover:no-underline"
            >
              Reintentar
            </button>
          </p>
        ) : availableCount === 0 ? (
          <p className="text-ink-soft">No quedan horas libres este mes. Prueba con el siguiente.</p>
        ) : (
          <p className="text-ink-soft">
            {availableCount === 1
              ? "1 día con horas libres"
              : `${availableCount} días con horas libres`}{" "}
            este mes.
          </p>
        )}
      </div>
    </div>
  );
}
