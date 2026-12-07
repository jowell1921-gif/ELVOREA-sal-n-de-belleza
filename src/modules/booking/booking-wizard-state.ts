import type { BookingSummary } from "./booking-api";

/**
 * Estado del asistente de reserva (lógica pura, probada sin navegador).
 *
 * Pasos: 1 especialidad · 2 servicio · 3 profesional · 4 fecha · 5 hora · 6 tus datos ·
 * 7 confirmación. Cambiar una elección anula las que dependen de ella (otro servicio → otra
 * disponibilidad → hay que volver a elegir hora).
 */
export const BOOKING_STEPS = [
  "Especialidad",
  "Servicio",
  "Profesional",
  "Fecha",
  "Hora",
  "Tus datos",
  "Confirmación",
] as const;

export type StepNumber = 1 | 2 | 3 | 4 | 5 | 6 | 7;

export interface WizardState {
  step: StepNumber;
  categorySlug?: string;
  serviceSlug?: string;
  /** `null` = sin preferencia; `undefined` = aún sin elegir. */
  professionalSlug?: string | null;
  date?: string;
  time?: string;
  booking?: BookingSummary;
  /** Aviso a mostrar al volver a un paso (p. ej. la hora acaba de ocuparse). */
  notice?: "slotTaken";
}

export type WizardAction =
  | { type: "category"; slug: string }
  | { type: "service"; slug: string }
  | { type: "professional"; slug: string | null }
  | { type: "date"; date: string }
  | { type: "time"; time: string }
  /** Quita la preferencia de profesional que venía en la URL («ver todos los servicios»). */
  | { type: "clearProfessional" }
  | { type: "goTo"; step: StepNumber }
  | { type: "slotTaken" }
  | { type: "completed"; booking: BookingSummary }
  | { type: "restart" };

export interface CatalogIndex {
  categoryOfService: (serviceSlug: string) => string | undefined;
  professionalsOfService: (serviceSlug: string) => readonly string[];
}

/** Estado inicial a partir de los parámetros de la URL (enlaces «Reservar» y «Reservar con…»). */
export function initialWizardState(
  preselect: { service?: string | null; professional?: string | null },
  catalog: CatalogIndex,
): WizardState {
  const service = preselect.service ?? undefined;
  const categorySlug = service ? catalog.categoryOfService(service) : undefined;
  const professional = preselect.professional ?? undefined;

  if (service && categorySlug) {
    const performs = professional && catalog.professionalsOfService(service).includes(professional);
    return performs
      ? { step: 4, categorySlug, serviceSlug: service, professionalSlug: professional }
      : { step: 3, categorySlug, serviceSlug: service };
  }
  return professional ? { step: 1, professionalSlug: professional } : { step: 1 };
}

export function wizardReducer(state: WizardState, action: WizardAction): WizardState {
  switch (action.type) {
    case "category":
      return {
        step: 2,
        categorySlug: action.slug,
        // La preferencia de profesional de la URL se mantiene mientras sigue siendo posible.
        professionalSlug: state.professionalSlug,
      };
    case "service":
      return {
        step: 3,
        categorySlug: state.categorySlug,
        serviceSlug: action.slug,
        professionalSlug: state.professionalSlug,
      };
    case "professional":
      return {
        step: 4,
        categorySlug: state.categorySlug,
        serviceSlug: state.serviceSlug,
        professionalSlug: action.slug,
      };
    case "clearProfessional":
      return { ...state, professionalSlug: undefined };
    case "date":
      return { ...state, step: 5, date: action.date, time: undefined, notice: undefined };
    case "time":
      return { ...state, step: 6, time: action.time, notice: undefined };
    case "goTo":
      // Solo hacia atrás (o al paso actual): nunca se salta un paso sin completarlo.
      if (action.step >= state.step || state.booking) return state;
      return { ...state, step: action.step, notice: undefined };
    case "slotTaken":
      return { ...state, step: 5, time: undefined, notice: "slotTaken" };
    case "completed":
      return { ...state, step: 7, booking: action.booking };
    case "restart":
      return { step: 1 };
  }
}
