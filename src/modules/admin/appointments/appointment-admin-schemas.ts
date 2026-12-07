import { z } from "zod";

import {
  APPOINTMENT_STATUSES,
  type AppointmentStatusValue,
} from "@/modules/booking/appointment-status";
import { isValidLocalDate, type LocalDate } from "@/modules/booking/zoned-time";

export const APPOINTMENTS_PAGE_SIZE = 25;

/**
 * Filtros de la agenda (vienen de la URL: se validan siempre).
 * - Sin búsqueda: la agenda de un día (por defecto, hoy).
 * - Con búsqueda: citas de cualquier fecha cuyo cliente coincide (nombre, correo o teléfono).
 */
const filtersSchema = z.object({
  fecha: z.string().refine(isValidLocalDate).optional().catch(undefined),
  estado: z.enum(APPOINTMENT_STATUSES).optional().catch(undefined),
  q: z.string().trim().max(100).optional().catch(undefined),
  pagina: z.coerce.number().int().min(1).max(1000).optional().catch(undefined),
});

export interface AppointmentFilters {
  date: LocalDate;
  status?: AppointmentStatusValue;
  search?: string;
  page: number;
}

export function parseAppointmentFilters(
  params: Record<string, string | string[] | undefined>,
  today: LocalDate,
): AppointmentFilters {
  const first = (value: string | string[] | undefined) => (Array.isArray(value) ? value[0] : value);
  const parsed = filtersSchema.parse({
    fecha: first(params["fecha"]),
    estado: first(params["estado"]),
    q: first(params["q"]),
    pagina: first(params["pagina"]),
  });
  return {
    date: parsed.fecha ?? today,
    status: parsed.estado,
    search: parsed.q || undefined,
    page: parsed.pagina ?? 1,
  };
}

export const changeAppointmentStatusSchema = z.object({
  id: z.uuid(),
  status: z.enum(APPOINTMENT_STATUSES),
  note: z
    .string()
    .trim()
    .max(300)
    .optional()
    .transform((value) => value || undefined),
});
