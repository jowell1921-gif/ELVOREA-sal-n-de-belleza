# Errores de la API v1

> Archivo generado por `npm run docs:api` desde `src/modules/api/errors.ts`. No lo edites a mano.

Todas las respuestas de error tienen la misma forma:

```json
{ "error": { "code": "SLOT_TAKEN", "message": "La hora ya no está libre.", "requestId": "…" } }
```

- Decide siempre por `code`, nunca por `message` (es para depurar y puede cambiar).
- `details` es opcional y solo aparece en los códigos que lo indican.
- La cabecera `X-Request-Id` (y `requestId`) identifica la petición en los registros del servidor.
- Un código nuevo puede aparecer en v1: trátalo como `INTERNAL_ERROR` si no lo conoces.

| Código | HTTP | Cuándo ocurre | Qué hace la app |
| --- | --- | --- | --- |
| `INVALID_JSON` | 400 | El cuerpo no es JSON válido, supera el tamaño máximo o falta `Content-Type: application/json` | Error de programación: revisar la petición |
| `VALIDATION_FAILED` | 422 | Algún campo no es válido. `details.issues` lista `{ path, message }` (mensajes en español) | Marcar los campos; los mensajes se pueden mostrar tal cual |
| `IDEMPOTENCY_KEY_REQUIRED` | 400 | Falta la cabecera `Idempotency-Key` (UUID) al crear una reserva | Generar un UUID al empezar la reserva y reutilizarlo en los reintentos |
| `UNAUTHENTICATED` | 401 | Falta la cabecera `Authorization: Bearer <token>` | Llevar al acceso con código |
| `SESSION_EXPIRED` | 401 | El token no existe, ha caducado (30 días) o se cerró la sesión (también al eliminar la cuenta) | Borrar el token guardado y pedir un código nuevo |
| `RATE_LIMITED` | 429 | Demasiadas peticiones seguidas (o un código nuevo antes de 60 s) | Esperar los segundos de la cabecera `Retry-After` antes de reintentar |
| `WRONG_CODE` | 422 | El código de acceso no es correcto (quedan intentos) | Pedir que lo revise en el correo |
| `CODE_EXPIRED` | 422 | No hay código vigente: caducó (10 min), ya se usó o se agotaron los 5 intentos | Ofrecer «pedir otro código» |
| `NO_CUSTOMER_PROFILE` | 409 | El correo verificado todavía no tiene ficha: se crea con la primera reserva | Mostrar el estado vacío y llevar a reservar |
| `SERVICE_UNAVAILABLE` | 404 | El servicio o el profesional no existen o ya no se reservan online | Recargar el catálogo |
| `SLOT_TAKEN` | 409 | La hora ya no está libre (otra persona la reservó antes) | Volver a consultar la disponibilidad y elegir otra hora |
| `CUSTOMER_OVERLAP` | 409 | La persona ya tiene otra cita a esa hora | Pedir que elija otra hora o revise sus citas |
| `BOOKING_LIMIT_REACHED` | 422 | Ya tiene 3 citas futuras pendientes o confirmadas | Explicar el límite y llevar a «Mis citas» |
| `APPOINTMENT_NOT_FOUND` | 404 | La cita no existe o es de otra persona (no se distingue a propósito) | Recargar «Mis citas» |
| `APPOINTMENT_NOT_ACTIVE` | 409 | La cita ya está anulada, completada o ha pasado | Recargar «Mis citas» |
| `CANCELLATION_TOO_LATE` | 409 | Faltan menos horas de las permitidas para anular (`details.cutoffHours`) | Indicar que llame o escriba al salón |
| `NOT_FOUND` | 404 | La ruta no existe | Error de programación |
| `INTERNAL_ERROR` | 500 | Fallo inesperado del servidor o de un proveedor (base de datos, correo) | Reintentar con espera creciente (máx. 3); citar el `requestId` si persiste |
