import { z } from "zod";

/** Estados de un mensaje de contacto en el panel (coinciden con el enum de la base de datos). */
export const CONTACT_STATUSES = ["NEW", "READ", "ANSWERED", "ARCHIVED"] as const;

export type ContactStatusValue = (typeof CONTACT_STATUSES)[number];

export const CONTACT_STATUS_LABELS: Record<ContactStatusValue, string> = {
  NEW: "Nuevo",
  READ: "Leído",
  ANSWERED: "Respondido",
  ARCHIVED: "Archivado",
};

export const MESSAGES_PAGE_SIZE = 20;

/** Filtros de la bandeja (vienen de la URL: se validan siempre). */
export const messageFiltersSchema = z.object({
  estado: z.enum(CONTACT_STATUSES).optional().catch(undefined),
  q: z.string().trim().max(100).optional().catch(undefined),
  pagina: z.coerce.number().int().min(1).max(1000).optional().catch(undefined),
});

export type MessageFilters = {
  status?: ContactStatusValue;
  search?: string;
  page: number;
};

export function parseMessageFilters(params: Record<string, string | string[] | undefined>) {
  const first = (value: string | string[] | undefined) => (Array.isArray(value) ? value[0] : value);
  const parsed = messageFiltersSchema.parse({
    estado: first(params["estado"]),
    q: first(params["q"]),
    pagina: first(params["pagina"]),
  });
  return {
    status: parsed.estado,
    search: parsed.q || undefined,
    page: parsed.pagina ?? 1,
  } satisfies MessageFilters;
}

export const updateMessageStatusSchema = z.object({
  id: z.uuid(),
  status: z.enum(CONTACT_STATUSES),
});

export const deleteMessageSchema = z.object({
  id: z.uuid(),
  confirmation: z.literal("BORRAR"),
});
