import { salon } from "@/content/salon";
import { formatOpeningRanges, weekdayNames } from "@/lib/format";
import { cn } from "@/lib/utils";

/** Tabla de horarios a partir de la configuración del salón (fuente única). */
export function OpeningHours({ className }: { className?: string }) {
  return (
    <table className={cn("w-full text-left", className)}>
      <caption className="sr-only">Horario de apertura</caption>
      <tbody>
        {salon.openingHours.map((entry) => {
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
