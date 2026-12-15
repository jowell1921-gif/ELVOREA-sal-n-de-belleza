import type { ServiceShare, WeekBucket } from "@/modules/admin/stats/stats";

const shortDate = new Intl.DateTimeFormat("es-ES", {
  day: "numeric",
  month: "short",
  timeZone: "UTC",
});
const weekLabel = (start: string) => shortDate.format(new Date(`${start}T12:00:00Z`));

/** Escala «redonda» para el eje: 4, 5, 10, 20, 25, 50… */
function niceMax(value: number): number {
  if (value <= 4) return 4;
  const magnitude = 10 ** Math.floor(Math.log10(value));
  const step = [1, 2, 2.5, 5, 10].find((factor) => factor * magnitude >= value) ?? 10;
  return step * magnitude;
}

/**
 * Visitas completadas por semana (Fase 8, D4: SVG propio, sin dependencias). Una sola serie: sin
 * leyenda; color de la marca, cuadrícula discreta, etiqueta directa solo en la última semana, y
 * descripción por barra al pasar el ratón o el foco. La tabla equivalente va debajo.
 */
export function WeeklyVisitsChart({ weeks }: { weeks: WeekBucket[] }) {
  const width = 640;
  const height = 220;
  const pad = { top: 16, right: 8, bottom: 28, left: 32 };
  const plotWidth = width - pad.left - pad.right;
  const plotHeight = height - pad.top - pad.bottom;
  const max = niceMax(Math.max(...weeks.map((week) => week.count)));
  const slot = plotWidth / weeks.length;
  const barWidth = Math.max(4, slot - 8);
  const y = (value: number) => pad.top + plotHeight - (value / max) * plotHeight;
  const ticks = [0, max / 2, max];
  const last = weeks.at(-1);

  return (
    <figure className="space-y-3">
      <svg
        viewBox={`0 0 ${width} ${height}`}
        className="h-auto w-full"
        role="img"
        aria-labelledby="visits-chart-title"
      >
        <title id="visits-chart-title">
          {`Visitas completadas por semana. Última semana: ${last?.count ?? 0}.`}
        </title>
        {ticks.map((tick) => (
          <g key={tick}>
            <line
              x1={pad.left}
              x2={width - pad.right}
              y1={y(tick)}
              y2={y(tick)}
              stroke="var(--color-ink)"
              strokeOpacity={tick === 0 ? 0.35 : 0.1}
              strokeWidth={1}
            />
            <text
              x={pad.left - 8}
              y={y(tick)}
              dy="0.32em"
              textAnchor="end"
              className="fill-ink-soft text-[11px] tabular-nums"
            >
              {tick}
            </text>
          </g>
        ))}
        {weeks.map((week, index) => {
          const x = pad.left + index * slot + (slot - barWidth) / 2;
          const barHeight = (week.count / max) * plotHeight;
          const isLast = index === weeks.length - 1;
          return (
            <g key={week.start} className="group">
              <title>{`Semana del ${weekLabel(week.start)}: ${week.count} ${week.count === 1 ? "visita" : "visitas"}`}</title>
              {/* Zona de puntería más grande que la barra. */}
              <rect
                x={pad.left + index * slot}
                y={pad.top}
                width={slot}
                height={plotHeight}
                fill="transparent"
              />
              {week.count > 0 ? (
                <path
                  d={`M${x},${y(0)} V${y(0) - barHeight + 4} q0,-4 4,-4 h${barWidth - 8} q4,0 4,4 V${y(0)} Z`}
                  fill="var(--color-bronze)"
                  className="transition-opacity group-hover:opacity-80"
                />
              ) : null}
              {isLast ? (
                <text
                  x={x + barWidth / 2}
                  y={y(week.count) - 6}
                  textAnchor="middle"
                  className="fill-ink text-[12px] font-medium tabular-nums"
                >
                  {week.count}
                </text>
              ) : null}
              {index % 2 === weeks.length % 2 || isLast ? (
                <text
                  x={pad.left + index * slot + slot / 2}
                  y={height - 8}
                  textAnchor="middle"
                  className="fill-ink-soft text-[11px]"
                >
                  {weekLabel(week.start)}
                </text>
              ) : null}
            </g>
          );
        })}
      </svg>
      <details>
        <summary className="text-ink-soft hover:text-ink w-fit cursor-pointer text-sm">
          Ver los datos en una tabla
        </summary>
        <table className="mt-3 text-sm">
          <caption className="sr-only">Visitas completadas por semana</caption>
          <thead>
            <tr className="text-ink-soft">
              <th scope="col" className="pr-6 text-left font-medium">
                Semana del
              </th>
              <th scope="col" className="text-right font-medium">
                Visitas
              </th>
            </tr>
          </thead>
          <tbody>
            {weeks.map((week) => (
              <tr key={week.start}>
                <td className="pr-6">{weekLabel(week.start)}</td>
                <td className="text-right tabular-nums">{week.count}</td>
              </tr>
            ))}
          </tbody>
        </table>
      </details>
    </figure>
  );
}

/**
 * Distribución de servicios reservados: barras horizontales (comparar magnitudes se lee mejor que en
 * una tarta). El texto va en tinta, nunca en el color de la barra; cada fila es su propia etiqueta.
 */
export function ServiceDistribution({ items }: { items: ServiceShare[] }) {
  const max = Math.max(...items.map((item) => item.count));
  return (
    <ul className="space-y-3">
      {items.map((item) => (
        <li key={item.name} className="grid gap-1.5">
          <div className="flex items-baseline justify-between gap-4 text-[0.9375rem]">
            <span>{item.name}</span>
            <span className="tabular-nums">
              {item.count} <span className="text-ink-soft text-sm">({item.percent} %)</span>
            </span>
          </div>
          <div aria-hidden="true" className="bg-ink/5 h-2 rounded-full">
            <div
              className="bg-bronze h-2 rounded-full"
              style={{ width: `${Math.max(2, (item.count / max) * 100)}%` }}
            />
          </div>
        </li>
      ))}
    </ul>
  );
}
