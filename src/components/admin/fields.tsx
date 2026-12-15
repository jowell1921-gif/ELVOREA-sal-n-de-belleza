import type { ReactNode } from "react";

import { controlClass } from "@/components/ui/form-field";
import { cn } from "@/lib/utils";

/**
 * Campos de los formularios del panel (Fase 8): etiqueta visible enlazada al control, ayuda
 * opcional enlazada con `aria-describedby` y el estilo común de la web. Sin estado: se pueden
 * renderizar desde Server Components dentro de `ActionForm`.
 */

const labelClass = "text-[0.9375rem] font-medium";

function Hint({ id, children }: { id: string; children?: ReactNode }) {
  if (!children) return null;
  return (
    <p id={`${id}-hint`} className="text-ink-soft text-sm">
      {children}
    </p>
  );
}

type Base = {
  id: string;
  name: string;
  label: string;
  hint?: ReactNode;
  className?: string;
  required?: boolean;
};

export function TextField({
  id,
  name,
  label,
  hint,
  className,
  required,
  defaultValue,
  type = "text",
  maxLength,
  autoComplete = "off",
  inputMode,
}: Base & {
  defaultValue?: string | null;
  type?: "text" | "email" | "date" | "time" | "search";
  maxLength?: number;
  autoComplete?: string;
  inputMode?: "decimal" | "numeric" | "text" | "tel" | "email";
}) {
  return (
    <div className={cn("flex flex-col gap-2", className)}>
      <label htmlFor={id} className={labelClass}>
        {label}
        {required ? null : <span className="text-ink-soft font-normal"> (opcional)</span>}
      </label>
      <input
        id={id}
        name={name}
        type={type}
        required={required}
        maxLength={maxLength}
        autoComplete={autoComplete}
        inputMode={inputMode}
        defaultValue={defaultValue ?? ""}
        aria-describedby={hint ? `${id}-hint` : undefined}
        className={controlClass(false)}
      />
      <Hint id={id}>{hint}</Hint>
    </div>
  );
}

export function NumberField({
  id,
  name,
  label,
  hint,
  className,
  defaultValue,
  min,
  max,
  step = 1,
}: Base & { defaultValue?: number; min?: number; max?: number; step?: number | "any" }) {
  return (
    <div className={cn("flex flex-col gap-2", className)}>
      <label htmlFor={id} className={labelClass}>
        {label}
      </label>
      <input
        id={id}
        name={name}
        type="number"
        required
        min={min}
        max={max}
        step={step}
        defaultValue={defaultValue}
        aria-describedby={hint ? `${id}-hint` : undefined}
        className={controlClass(false)}
      />
      <Hint id={id}>{hint}</Hint>
    </div>
  );
}

export function TextAreaField({
  id,
  name,
  label,
  hint,
  className,
  required,
  defaultValue,
  maxLength,
  rows = 3,
}: Base & { defaultValue?: string | null; maxLength?: number; rows?: number }) {
  return (
    <div className={cn("flex flex-col gap-2", className)}>
      <label htmlFor={id} className={labelClass}>
        {label}
        {required ? null : <span className="text-ink-soft font-normal"> (opcional)</span>}
      </label>
      <textarea
        id={id}
        name={name}
        required={required}
        maxLength={maxLength}
        rows={rows}
        defaultValue={defaultValue ?? ""}
        aria-describedby={hint ? `${id}-hint` : undefined}
        className={controlClass(false)}
      />
      <Hint id={id}>{hint}</Hint>
    </div>
  );
}

export function SelectField({
  id,
  name,
  label,
  hint,
  className,
  defaultValue,
  options,
}: Base & { defaultValue?: string; options: { value: string; label: string }[] }) {
  return (
    <div className={cn("flex flex-col gap-2", className)}>
      <label htmlFor={id} className={labelClass}>
        {label}
      </label>
      <select
        id={id}
        name={name}
        required
        defaultValue={defaultValue}
        aria-describedby={hint ? `${id}-hint` : undefined}
        className={controlClass(false)}
      >
        {options.map((option) => (
          <option key={option.value} value={option.value}>
            {option.label}
          </option>
        ))}
      </select>
      <Hint id={id}>{hint}</Hint>
    </div>
  );
}

export function CheckboxField({
  id,
  name,
  label,
  hint,
  className,
  defaultChecked,
  value,
}: Omit<Base, "required"> & { defaultChecked?: boolean; value?: string }) {
  return (
    <div className={cn("flex items-start gap-3", className)}>
      <input
        id={id}
        name={name}
        type="checkbox"
        value={value}
        defaultChecked={defaultChecked}
        aria-describedby={hint ? `${id}-hint` : undefined}
        className="accent-ink mt-1 size-5 shrink-0"
      />
      <div>
        <label htmlFor={id} className={labelClass}>
          {label}
        </label>
        <Hint id={id}>{hint}</Hint>
      </div>
    </div>
  );
}

/** Grupo de casillas (p. ej. profesionales de un servicio) con su leyenda. */
export function CheckboxGroup({
  legend,
  name,
  options,
  selected,
  hint,
}: {
  legend: string;
  name: string;
  options: { value: string; label: string; detail?: string }[];
  selected: readonly string[];
  hint?: ReactNode;
}) {
  return (
    <fieldset className="space-y-3">
      <legend className={labelClass}>{legend}</legend>
      {hint ? <p className="text-ink-soft text-sm">{hint}</p> : null}
      <div className="grid gap-3 sm:grid-cols-2">
        {options.map((option) => (
          <CheckboxField
            key={option.value}
            id={`${name}-${option.value}`}
            name={name}
            value={option.value}
            label={option.label}
            hint={option.detail}
            defaultChecked={selected.includes(option.value)}
          />
        ))}
      </div>
    </fieldset>
  );
}
