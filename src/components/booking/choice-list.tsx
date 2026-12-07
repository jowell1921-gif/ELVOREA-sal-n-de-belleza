import type { ReactNode } from "react";

import { cn } from "@/lib/utils";

export interface Choice {
  id: string;
  title: string;
  /** Texto secundario bajo el título. */
  detail?: ReactNode;
  /** Dato alineado a la derecha (precio), unido por la línea de puntos de la carta. */
  aside?: string;
}

/**
 * Lista de opciones con el aspecto de la carta de precios del salón (nombre · puntos · precio).
 * Cada opción es un botón: elegirla avanza al paso siguiente. La elegida se marca con aria-pressed.
 */
export function ChoiceList({
  label,
  choices,
  selectedId,
  onChoose,
}: {
  label: string;
  choices: Choice[];
  selectedId?: string;
  onChoose: (id: string) => void;
}) {
  return (
    <ul aria-label={label} className="border-sand border-t">
      {choices.map((choice) => {
        const selected = choice.id === selectedId;
        return (
          <li key={choice.id} className="border-sand border-b">
            <button
              type="button"
              aria-pressed={selected}
              onClick={() => onChoose(choice.id)}
              className={cn(
                "group w-full px-1 py-5 text-left transition-colors duration-300 sm:px-3",
                selected ? "bg-white" : "hover:bg-white/60",
              )}
            >
              <span className="flex items-baseline gap-3">
                <span
                  aria-hidden="true"
                  className={cn(
                    "size-2 shrink-0 self-center rounded-full border transition-colors",
                    selected ? "border-ink bg-ink" : "border-ink/40 group-hover:border-ink",
                  )}
                />
                <span className="font-display text-[1.375rem] leading-tight sm:text-[1.625rem]">
                  {choice.title}
                </span>
                {choice.aside ? (
                  <>
                    <span aria-hidden="true" className="leader group-hover:border-ink-soft" />
                    <span className="shrink-0 tabular-nums">{choice.aside}</span>
                  </>
                ) : null}
              </span>
              {choice.detail ? (
                <span className="text-ink-soft mt-1.5 block pl-5 text-[0.9375rem]">
                  {choice.detail}
                </span>
              ) : null}
            </button>
          </li>
        );
      })}
    </ul>
  );
}
