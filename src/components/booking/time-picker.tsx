"use client";

import { CircleAlert, LoaderCircle } from "lucide-react";
import { useEffect, useState } from "react";

import { cn } from "@/lib/utils";
import type { AvailabilityResponse } from "@/modules/booking/booking-api";
import type { BookingApiClient } from "@/modules/booking/booking-client";
import { formatLocalDateLong } from "@/modules/booking/booking-format";
import { timeToMinutes, type LocalDate } from "@/modules/booking/zoned-time";

/** Mediodía: separa las horas de mañana y de tarde. */
const AFTERNOON_FROM = 14 * 60;

/**
 * Horas libres de un día, consultadas al servidor al abrir el paso (la agenda puede haber cambiado
 * desde que se eligió la fecha).
 */
export function TimePicker({
  api,
  service,
  professional,
  date,
  selected,
  slotTaken,
  onChoose,
  onChangeDate,
}: {
  api: BookingApiClient;
  service: string;
  professional: string | null;
  date: LocalDate;
  selected?: string;
  /** La hora elegida antes acaba de ocuparse. */
  slotTaken: boolean;
  onChoose: (time: string) => void;
  onChangeDate: () => void;
}) {
  const [result, setResult] = useState<{ key: string; data: AvailabilityResponse } | null>(null);
  const [attempt, setAttempt] = useState(0);
  const key = `${service}|${professional ?? ""}|${date}|${attempt}`;

  useEffect(() => {
    let active = true;
    void api.availability({ service, professional, from: date, days: 1 }).then((data) => {
      if (active) setResult({ key, data });
    });
    return () => {
      active = false;
    };
  }, [api, service, professional, date, key]);

  const data = result?.key === key ? result.data : null;
  const times = data?.status === "ok" ? (data.days[date] ?? []) : [];
  const groups = [
    { label: "Mañana", times: times.filter((time) => (timeToMinutes(time) ?? 0) < AFTERNOON_FROM) },
    { label: "Tarde", times: times.filter((time) => (timeToMinutes(time) ?? 0) >= AFTERNOON_FROM) },
  ].filter((group) => group.times.length > 0);

  return (
    <div>
      <p className="text-lede first-letter:uppercase">{formatLocalDateLong(date)}</p>

      {slotTaken ? (
        <p
          role="alert"
          className="border-error/40 text-error mt-5 flex gap-3 rounded-sm border p-4"
        >
          <CircleAlert aria-hidden="true" className="mt-0.5 size-5 shrink-0" />
          Esa hora acaba de reservarla otra persona. Elige otra, por favor.
        </p>
      ) : null}

      <div className="mt-6" aria-live="polite" aria-busy={!data}>
        {!data ? (
          <p className="text-ink-soft flex items-center gap-2">
            <LoaderCircle
              aria-hidden="true"
              className="size-4 animate-spin motion-reduce:animate-none"
            />
            Consultando las horas libres…
          </p>
        ) : data.status !== "ok" ? (
          <p className="text-error">
            No hemos podido consultar las horas libres.{" "}
            <button
              type="button"
              onClick={() => setAttempt((value) => value + 1)}
              className="text-ink gold-pill text-pill hover:text-ink focus-visible:text-ink underline underline-offset-4 hover:no-underline"
            >
              Reintentar
            </button>
          </p>
        ) : groups.length === 0 ? (
          <p>
            Ya no quedan horas libres este día.{" "}
            <button
              type="button"
              onClick={onChangeDate}
              className="gold-pill text-pill hover:text-ink focus-visible:text-ink underline underline-offset-4 hover:no-underline"
            >
              Elegir otra fecha
            </button>
          </p>
        ) : (
          <div className="space-y-8">
            {groups.map((group) => (
              <section key={group.label} aria-labelledby={`slots-${group.label}`}>
                <h3
                  id={`slots-${group.label}`}
                  className="text-ink-soft font-sans text-sm font-medium"
                >
                  {group.label}
                </h3>
                <ul className="mt-3 grid grid-cols-3 gap-2 sm:grid-cols-5 lg:grid-cols-6">
                  {group.times.map((time) => (
                    <li key={time}>
                      <button
                        type="button"
                        aria-pressed={time === selected}
                        onClick={() => onChoose(time)}
                        className={cn(
                          "h-12 w-full rounded-full border tabular-nums transition-colors duration-200",
                          time === selected
                            ? "bg-ink text-cream border-ink"
                            : "border-ink/25 hover:bg-ink hover:text-cream hover:border-ink bg-white",
                        )}
                      >
                        {time}
                      </button>
                    </li>
                  ))}
                </ul>
              </section>
            ))}
          </div>
        )}
      </div>
    </div>
  );
}
