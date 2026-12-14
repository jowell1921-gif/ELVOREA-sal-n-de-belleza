/**
 * Catálogo de errores de la API /api/v1 (E-021). Fuente única: lo usan el servidor, el contrato
 * OpenAPI y la guía de la app (`docs/flutter/errores.md`, generada). Los códigos son estables: la
 * app decide qué hacer según `code`; `message` es solo para depurar y no se muestra al usuario.
 */
export const API_ERRORS = {
  INVALID_JSON: {
    status: 400,
    when: "El cuerpo no es JSON válido, supera el tamaño máximo o falta `Content-Type: application/json`",
    app: "Error de programación: revisar la petición",
  },
  VALIDATION_FAILED: {
    status: 422,
    when: "Algún campo no es válido. `details.issues` lista `{ path, message }` (mensajes en español)",
    app: "Marcar los campos; los mensajes se pueden mostrar tal cual",
  },
  IDEMPOTENCY_KEY_REQUIRED: {
    status: 400,
    when: "Falta la cabecera `Idempotency-Key` (UUID) al crear una reserva",
    app: "Generar un UUID al empezar la reserva y reutilizarlo en los reintentos",
  },
  UNAUTHENTICATED: {
    status: 401,
    when: "Falta la cabecera `Authorization: Bearer <token>`",
    app: "Llevar al acceso con código",
  },
  SESSION_EXPIRED: {
    status: 401,
    when: "El token no existe, ha caducado (30 días) o se cerró la sesión (también al eliminar la cuenta)",
    app: "Borrar el token guardado y pedir un código nuevo",
  },
  RATE_LIMITED: {
    status: 429,
    when: "Demasiadas peticiones seguidas (o un código nuevo antes de 60 s)",
    app: "Esperar los segundos de la cabecera `Retry-After` antes de reintentar",
  },
  WRONG_CODE: {
    status: 422,
    when: "El código de acceso no es correcto (quedan intentos)",
    app: "Pedir que lo revise en el correo",
  },
  CODE_EXPIRED: {
    status: 422,
    when: "No hay código vigente: caducó (10 min), ya se usó o se agotaron los 5 intentos",
    app: "Ofrecer «pedir otro código»",
  },
  NO_CUSTOMER_PROFILE: {
    status: 409,
    when: "El correo verificado todavía no tiene ficha: se crea con la primera reserva",
    app: "Mostrar el estado vacío y llevar a reservar",
  },
  SERVICE_UNAVAILABLE: {
    status: 404,
    when: "El servicio o el profesional no existen o ya no se reservan online",
    app: "Recargar el catálogo",
  },
  SLOT_TAKEN: {
    status: 409,
    when: "La hora ya no está libre (otra persona la reservó antes)",
    app: "Volver a consultar la disponibilidad y elegir otra hora",
  },
  CUSTOMER_OVERLAP: {
    status: 409,
    when: "La persona ya tiene otra cita a esa hora",
    app: "Pedir que elija otra hora o revise sus citas",
  },
  BOOKING_LIMIT_REACHED: {
    status: 422,
    when: "Ya tiene 3 citas futuras pendientes o confirmadas",
    app: "Explicar el límite y llevar a «Mis citas»",
  },
  APPOINTMENT_NOT_FOUND: {
    status: 404,
    when: "La cita no existe o es de otra persona (no se distingue a propósito)",
    app: "Recargar «Mis citas»",
  },
  APPOINTMENT_NOT_ACTIVE: {
    status: 409,
    when: "La cita ya está anulada, completada o ha pasado",
    app: "Recargar «Mis citas»",
  },
  CANCELLATION_TOO_LATE: {
    status: 409,
    when: "Faltan menos horas de las permitidas para anular (`details.cutoffHours`)",
    app: "Indicar que llame o escriba al salón",
  },
  NOT_FOUND: {
    status: 404,
    when: "La ruta no existe",
    app: "Error de programación",
  },
  INTERNAL_ERROR: {
    status: 500,
    when: "Fallo inesperado del servidor o de un proveedor (base de datos, correo)",
    app: "Reintentar con espera creciente (máx. 3); citar el `requestId` si persiste",
  },
} as const satisfies Record<string, { status: number; when: string; app: string }>;

export type ApiErrorCode = keyof typeof API_ERRORS;

/** Error de negocio o de petición que la API traduce a `{ error: { code, message, … } }`. */
export class ApiError extends Error {
  constructor(
    readonly code: ApiErrorCode,
    message: string,
    readonly details?: Record<string, unknown>,
    /** Segundos para la cabecera `Retry-After` (solo con RATE_LIMITED). */
    readonly retryAfter?: number,
  ) {
    super(message);
    this.name = "ApiError";
  }

  get status(): number {
    return API_ERRORS[this.code].status;
  }
}
