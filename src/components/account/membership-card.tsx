import { formatLocalDateLong } from "@/modules/booking/booking-format";
import { toLocalDate } from "@/modules/booking/zoned-time";
import type { ClubMembership, ClubProgram } from "@/modules/club/club-repository";

/**
 * Nivel del cliente en el Beauty Club: nivel actual, escalera de niveles, progreso y fecha de
 * revisión. Todo llega calculado del servidor (E-019); aquí solo se presenta.
 */
export function MembershipCard({
  program,
  membership,
  timezone,
}: {
  program: ClubProgram;
  membership: ClubMembership;
  timezone: string;
}) {
  const { tier, next, visitsInWindow, reviewDate } = membership;
  const visits = (count: number) => `${count} ${count === 1 ? "visita" : "visitas"}`;

  return (
    <div className="bg-ink text-cream overflow-hidden rounded-sm">
      <div className="grid gap-10 p-7 sm:p-10 lg:grid-cols-[1.1fr_1fr] lg:gap-14">
        <div>
          <p className="text-champagne text-sm">Tu nivel</p>
          <p className="font-display mt-2 text-[3.5rem] leading-none sm:text-[4.5rem]">
            {tier ? tier.name : "Aún sin nivel"}
          </p>
          <p className="text-cream/75 mt-5 max-w-md">
            {visits(visitsInWindow)} completada{visitsInWindow === 1 ? "" : "s"} en los últimos{" "}
            {program.windowMonths} meses.
            {reviewDate
              ? ` Mantienes ${tier?.name} hasta el ${formatLocalDateLong(toLocalDate(reviewDate, timezone))} aunque no vuelvas; cada visita nueva amplía la fecha.`
              : ""}
          </p>

          {next ? (
            <div className="mt-8 max-w-md">
              <div className="flex items-baseline justify-between gap-4 text-sm">
                <span id="club-progress-label">Hacia {next.tier.name}</span>
                <span className="text-cream/75">
                  {next.remaining === 1
                    ? "Te falta 1 visita"
                    : `Te faltan ${next.remaining} visitas`}
                </span>
              </div>
              <div
                role="progressbar"
                aria-labelledby="club-progress-label"
                aria-valuemin={0}
                aria-valuemax={100}
                aria-valuenow={Math.round(next.progress * 100)}
                aria-valuetext={`${visits(visitsInWindow)} de ${next.tier.minVisits}`}
                className="bg-cream/15 mt-3 h-1.5 overflow-hidden rounded-full"
              >
                <div
                  className="bg-champagne h-full rounded-full transition-[width] duration-700"
                  style={{ width: `${Math.max(4, next.progress * 100)}%` }}
                />
              </div>
            </div>
          ) : (
            <p className="text-champagne mt-8">Has llegado al nivel más alto del Beauty Club.</p>
          )}
        </div>

        <ol aria-label="Niveles del Beauty Club" className="border-cream/15 space-y-0 border-l">
          {program.tiers.map((rule, index) => {
            const reached = visitsInWindow >= rule.minVisits;
            const current = rule.code === tier?.code;
            return (
              <li
                key={rule.code}
                aria-current={current ? "step" : undefined}
                className="relative py-4 pl-7"
              >
                <span
                  aria-hidden="true"
                  className={
                    "absolute top-[1.45rem] -left-[5px] size-[9px] rounded-full " +
                    (reached ? "bg-champagne" : "border-cream/40 bg-ink border")
                  }
                />
                <p className="flex items-baseline gap-3">
                  <span className="text-cream/50 text-sm tabular-nums">{index + 1}</span>
                  <span
                    className={
                      "font-display text-[1.5rem] leading-tight " +
                      (current ? "text-champagne" : reached ? "" : "text-cream/60")
                    }
                  >
                    {rule.name}
                  </span>
                  <span className="text-cream/60 text-sm">
                    {rule.minVisits === 0 ? "desde el inicio" : `desde ${visits(rule.minVisits)}`}
                  </span>
                </p>
              </li>
            );
          })}
        </ol>
      </div>
    </div>
  );
}
