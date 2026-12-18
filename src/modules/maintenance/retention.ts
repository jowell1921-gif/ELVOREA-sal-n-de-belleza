import { timingSafeEqual } from "node:crypto";

/**
 * Plazos de conservación de la política de privacidad (P-001 a P-003, E-034). Lógica pura: se
 * prueba sin base de datos.
 *
 * - Mensajes de contacto: como máximo 12 meses desde su recepción.
 * - Datos de reservas: como máximo 12 meses desde la última cita; después se anonimizan (la cita
 *   se conserva sin datos que identifiquen a nadie, solo para estadísticas).
 * - Códigos de acceso: se borran un día después de caducar (no sirven para nada).
 */
export const RETENTION_MONTHS = 12;

/** Clientes anonimizados como máximo en cada ejecución: acota la duración de la tarea. */
export const ANONYMIZE_BATCH = 50;

export type RetentionCutoffs = {
  /** Mensajes y datos de reservas anteriores a esta fecha ya no se conservan. */
  retainedSince: Date;
  /** Códigos de acceso caducados antes de esta fecha se borran. */
  expiredCodesBefore: Date;
};

export function retentionCutoffs(now: Date): RetentionCutoffs {
  const retainedSince = new Date(now);
  retainedSince.setUTCMonth(retainedSince.getUTCMonth() - RETENTION_MONTHS);
  return {
    retainedSince,
    expiredCodesBefore: new Date(now.getTime() - 24 * 60 * 60 * 1000),
  };
}

/**
 * Vercel Cron llama con «Authorization: Bearer <CRON_SECRET>». Sin secreto configurado, nadie
 * puede lanzar la tarea. Comparación en tiempo constante.
 */
export function isAuthorizedCronRequest(
  header: string | null,
  secret: string | undefined,
): boolean {
  if (!secret || !header) return false;
  const expected = Buffer.from(`Bearer ${secret}`);
  const received = Buffer.from(header);
  return expected.length === received.length && timingSafeEqual(expected, received);
}
