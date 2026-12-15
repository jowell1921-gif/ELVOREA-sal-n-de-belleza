import type { OpeningHours as OpeningHoursEntry } from "@/content/schemas";
import { formatOpeningRanges, weekdayNames } from "@/lib/format";
import { cn } from "@/lib/utils";

/** Tabla de horarios a partir del horario vigente del salón (instantánea de la web, E-030). */
export function OpeningHours({
  hours,
  className,
}: {
  hours: readonly OpeningHoursEntry[];
  className?: string;
}) {
  return (
    <table className={cn("w-full text-left", className)}>
      <caption className="sr-only">Horario de apertura</caption>
      <tbody>
        {hours.map((entry) => {
          const closed = entry.ranges.length === 0;
          return (
            <tr key={entry.day} className="border-sand/80 border-b last:border-0">
              <th scope="row" className="py-3 pr-6 font-normal">
                {weekdayNames[entry.day]}
              </th>
              <td className={cn("py-3 text-right tabular-nums", closed && "text-ink-soft")}>
                {formatOpeningRanges(entry)}
              </td>
            </tr>
          );
        })}
      </tbody>
    </table>
  );
}
