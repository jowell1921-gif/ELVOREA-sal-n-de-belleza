import { controlClass } from "@/components/ui/form-field";
import { minutesToClock } from "@/modules/admin/form-helpers";

const DAYS = ["Lunes", "Martes", "Miércoles", "Jueves", "Viernes", "Sábado", "Domingo"];

/**
 * Horario semanal con hasta dos tramos por día (jornada partida). Un día sin tramos = cerrado o
 * libre. Campos `d{día}-{tramo}-start|end` que lee `readWeeklyRanges` en el servidor.
 */
export function WeeklyHoursFields({
  idPrefix,
  ranges,
}: {
  idPrefix: string;
  ranges: { weekday: number; startsAt: number; endsAt: number }[];
}) {
  return (
    <div className="overflow-x-auto">
      <table className="w-full min-w-[34rem] text-left text-[0.9375rem]">
        <caption className="sr-only">Horario semanal: hasta dos tramos por día</caption>
        <thead>
          <tr className="text-ink-soft text-sm">
            <th scope="col" className="py-2 pr-4 font-medium">
              Día
            </th>
            <th scope="col" className="py-2 pr-4 font-medium">
              Primer tramo
            </th>
            <th scope="col" className="py-2 font-medium">
              Segundo tramo (opcional)
            </th>
          </tr>
        </thead>
        <tbody>
          {DAYS.map((day, index) => {
            const weekday = index + 1;
            const dayRanges = ranges
              .filter((range) => range.weekday === weekday)
              .sort((a, b) => a.startsAt - b.startsAt);
            return (
              <tr key={day} className="border-ink/10 border-t">
                <th scope="row" className="py-3 pr-4 font-normal">
                  {day}
                </th>
                {[0, 1].map((slot) => {
                  const range = dayRanges[slot];
                  const base = `${idPrefix}-d${weekday}-${slot}`;
                  return (
                    <td key={slot} className="py-3 pr-4">
                      <div className="flex items-center gap-2">
                        <label htmlFor={`${base}-start`} className="sr-only">
                          {day}, tramo {slot + 1}: desde
                        </label>
                        <input
                          id={`${base}-start`}
                          name={`d${weekday}-${slot}-start`}
                          type="time"
                          step={300}
                          defaultValue={range ? minutesToClock(range.startsAt) : ""}
                          className={`${controlClass(false)} max-w-[8.5rem] px-3 py-2`}
                        />
                        <span aria-hidden="true">–</span>
                        <label htmlFor={`${base}-end`} className="sr-only">
                          {day}, tramo {slot + 1}: hasta
                        </label>
                        <input
                          id={`${base}-end`}
                          name={`d${weekday}-${slot}-end`}
                          type="time"
                          step={300}
                          defaultValue={range ? minutesToClock(range.endsAt) : ""}
                          className={`${controlClass(false)} max-w-[8.5rem] px-3 py-2`}
                        />
                      </div>
                    </td>
                  );
                })}
              </tr>
            );
          })}
        </tbody>
      </table>
    </div>
  );
}
