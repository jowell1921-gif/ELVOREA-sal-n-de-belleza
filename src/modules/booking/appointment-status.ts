/**
 * Estados de una cita y cambios permitidos (lógica pura, compartida por el panel y las pruebas).
 *
 *   PENDIENTE ──► CONFIRMADA ──► COMPLETADA ◄─► NO PRESENTADO
 *       │             │
 *       └──► CANCELADA ◄┘
 *
 * «Completada» y «No presentado» solo cuando la cita ya ha empezado, y se pueden corregir entre sí
 * (un error al marcar). Una cita cancelada no se reactiva: su hora puede estar ya ocupada.
 */
export const APPOINTMENT_STATUSES = [
  "PENDING",
  "CONFIRMED",
  "CANCELLED",
  "COMPLETED",
  "NO_SHOW",
] as const;

export type AppointmentStatusValue = (typeof APPOINTMENT_STATUSES)[number];

export const APPOINTMENT_STATUS_LABELS: Record<AppointmentStatusValue, string> = {
  PENDING: "Pendiente",
  CONFIRMED: "Confirmada",
  CANCELLED: "Cancelada",
  COMPLETED: "Completada",
  NO_SHOW: "No presentado",
};

/** Texto del botón que lleva a cada estado. */
export const APPOINTMENT_ACTION_LABELS: Record<AppointmentStatusValue, string> = {
  PENDING: "Marcar como pendiente",
  CONFIRMED: "Confirmar",
  CANCELLED: "Cancelar la cita",
  COMPLETED: "Marcar como completada",
  NO_SHOW: "Marcar como no presentado",
};

const TRANSITIONS: Record<AppointmentStatusValue, readonly AppointmentStatusValue[]> = {
  PENDING: ["CONFIRMED", "CANCELLED"],
  CONFIRMED: ["COMPLETED", "NO_SHOW", "CANCELLED"],
  COMPLETED: ["NO_SHOW"],
  NO_SHOW: ["COMPLETED"],
  CANCELLED: [],
};

const NEEDS_STARTED: readonly AppointmentStatusValue[] = ["COMPLETED", "NO_SHOW"];

/** Estados a los que puede pasar una cita ahora mismo. */
export function allowedTransitions(
  from: AppointmentStatusValue,
  startsAt: Date,
  now: Date,
): AppointmentStatusValue[] {
  return TRANSITIONS[from].filter((to) => !NEEDS_STARTED.includes(to) || startsAt <= now);
}

export function canTransition(
  from: AppointmentStatusValue,
  to: AppointmentStatusValue,
  startsAt: Date,
  now: Date,
): boolean {
  return allowedTransitions(from, startsAt, now).includes(to);
}

/** Cambios que se comunican al cliente por correo. */
export function notifiesCustomer(to: AppointmentStatusValue): to is "CONFIRMED" | "CANCELLED" {
  return to === "CONFIRMED" || to === "CANCELLED";
}
