import { cn } from "@/lib/utils";
import { BOOKING_STEPS, type StepNumber } from "@/modules/booking/booking-wizard-state";

/**
 * Progreso de la reserva: una secuencia real de pasos, por eso va numerada. Los pasos completados
 * son botones para volver a ellos; los siguientes no se pueden saltar.
 */
export function StepProgress({
  step,
  onGoTo,
  locked,
}: {
  step: StepNumber;
  onGoTo: (step: StepNumber) => void;
  /** Tras confirmar, ya no se vuelve atrás. */
  locked: boolean;
}) {
  return (
    <nav aria-label="Pasos de la reserva">
      <p className="text-ink-soft text-sm md:hidden" aria-hidden="true">
        Paso {step} de {BOOKING_STEPS.length}
      </p>
      <ol className="mt-2 grid grid-cols-7 gap-1.5 md:mt-0 md:gap-2">
        {BOOKING_STEPS.map((label, index) => {
          const number = (index + 1) as StepNumber;
          const done = number < step;
          const current = number === step;
          const bar = (
            <>
              <span
                aria-hidden="true"
                className={cn(
                  "block h-0.5 w-full transition-colors duration-500",
                  done || current ? "bg-ink" : "bg-sand",
                )}
              />
              <span
                className={cn(
                  "mt-2 hidden text-left text-sm md:block",
                  current ? "text-ink font-medium" : "text-ink-soft",
                )}
              >
                <span className="tabular-nums">{number}.</span> {label}
              </span>
              <span className="sr-only md:hidden">
                {number}. {label}
              </span>
            </>
          );
          return (
            <li key={label} aria-current={current ? "step" : undefined}>
              {done && !locked ? (
                <button
                  type="button"
                  onClick={() => onGoTo(number)}
                  className="group hover:[&>span:first-child]:bg-bronze block w-full py-1"
                  aria-label={`Volver al paso ${number}: ${label}`}
                >
                  {bar}
                </button>
              ) : (
                <div className="py-1">{bar}</div>
              )}
            </li>
          );
        })}
      </ol>
    </nav>
  );
}
