# Guía de integración para la app Flutter

La app móvil de ELVOREA (tema oscuro, solo para clientes) usa **el mismo backend que la web**: la API
REST `/api/v1`. No hay lógica de negocio duplicada: precios, horas libres, niveles del Beauty Club y
plazos de anulación los calcula siempre el servidor (decisión E-021).

> ELVOREA es un **proyecto de demostración**. `GET /salon` devuelve `isDemo: true` y `demoNotice`:
> la app debe mostrar ese aviso de forma visible, igual que la web.

## Qué entregamos

| Archivo                                        | Para qué sirve                                                  |
| ---------------------------------------------- | --------------------------------------------------------------- |
| [`../api/openapi.json`](../api/openapi.json)   | Contrato OpenAPI 3.1, generado del código (`npm run docs:api`)  |
| [`errores.md`](errores.md)                     | Catálogo de códigos de error y qué debe hacer la app (generado) |
| [`reglas-de-negocio.md`](reglas-de-negocio.md) | Reglas que la app muestra pero nunca decide                     |
| [`ejemplos.md`](ejemplos.md)                   | Peticiones y respuestas reales del servidor de pruebas          |

Una prueba unitaria impide que `openapi.json` y `errores.md` se separen del código. Otra prueba E2E
recorre la API como lo hará la app (`tests/e2e/api-v1.spec.ts`), validando cada petición y respuesta
contra el contrato publicado.

## 1. Generar el cliente

Genera los modelos y llamadas desde `openapi.json` (por ejemplo con `openapi-generator` y el
generador `dart-dio`). Cada operación tiene un `operationId` estable (`getSalon`, `createBooking`,
`getMe`…) que da nombre a los métodos. Los esquemas de respuesta tienen nombre propio en
`components.schemas` (`Salon`, `Catalog`, `Me`, `Availability`…).

URL base: `https://<dominio>/api/v1` (el dominio se comprará más adelante; en desarrollo,
`http://<ip-del-equipo>:3000/api/v1`).

## 2. Acceso sin contraseña

1. `requestLoginCode` con `{ email }` → `202`. Llega un código de 6 cifras al correo (caduca en 10
   minutos). Responde igual exista o no la cuenta.
2. `verifyLoginCode` con `{ email, code }` → `{ token, expiresAt, email }`.
3. Guarda el `token` en almacenamiento seguro (`flutter_secure_storage`) y envíalo en cada operación
   de «Mi cuenta» y reservas: `Authorization: Bearer <token>`.
4. El token dura 30 días y **no se renueva**. Con `SESSION_EXPIRED` (401) se borra y se vuelve al paso 1.
5. `signOut` cierra la sesión en el servidor (y la app borra el token).

La app no usa captcha (la web usa Turnstile): a cambio, sus límites de peticiones son más estrictos.
La verificación de integridad de la app (Play Integrity / App Attest) está prevista para la Fase 10.

## 3. Convenciones

- **Errores**: siempre `{ "error": { "code", "message", "details?", "requestId" } }`. Decide por
  `code` (ver [errores.md](errores.md)); `message` es para depurar, no para mostrar.
- **`X-Request-Id`** en todas las respuestas: inclúyelo en los informes de error.
- **`429 RATE_LIMITED`**: respeta la cabecera `Retry-After` (segundos).
- **Precios en céntimos** (`priceCents`) y `priceFrom: true` = precio orientativo «desde».
- **Fechas**: `startsAt` en ISO 8601 con zona; `date` (`YYYY-MM-DD`) y `time` (`HH:MM`) ya en la hora
  del salón (`Europe/Madrid`). Muestra esas, no conviertas a la zona del móvil.
- **Imágenes**: URL absolutas con `width`, `height` y `alt` (úsalo como `semanticLabel`). `image`
  puede ser `null` si el salón aún no ha entregado la foto.
- **Compatibilidad**: en v1 solo se añaden campos, operaciones y valores. Ignora los campos que no
  conozcas y ten un caso por defecto para estados y códigos nuevos.

## 4. Flujos principales

**Reserva** (mismo orden que la web): categoría → servicio (`listServices`) → profesional opcional
(`professionalSlugs` del servicio) → `getAvailability` (`service`, `professional?`, `from`, `days` ≤ 42)
→ hora → acceso si no hay token → `createBooking`.

- Genera un **UUID** al empezar la reserva y envíalo en la cabecera `Idempotency-Key`; reutilízalo
  si reintentas tras un fallo de red: no se duplicará la cita.
- El correo no se envía: es el de la sesión. El cuerpo lleva nombre, apellidos, teléfono,
  observaciones opcionales, `privacy: true` (aceptación de la política de privacidad, cuya URL y
  versión da `getSalon`), servicio, profesional (`null` = cualquiera), fecha y hora.
- La reserva queda **pendiente** hasta que el salón la confirma. Llegan correos al cliente.
- `SLOT_TAKEN` → vuelve a pedir la disponibilidad.

**Mi cuenta**: `getMe` devuelve perfil, próximas citas (con `cancellable`), historial de visitas y el
Beauty Club. Sin reservas previas, `profile` es `null`: muestra un estado vacío que invite a reservar.

- `updateMe` envía nombre, apellidos, teléfono y `birthDate` (opcional, `null` para borrarla).
- `cancelAppointment` solo si `cancellable` es `true`; si no, indica que llame o escriba al salón.
- `joinClub` (`acceptTerms: true`, tras mostrar las condiciones) y `leaveClub`.
- `deleteMe` elimina la cuenta (pide confirmación explícita antes): el token deja de valer.

**Contacto**: `sendContactMessage` (mismos campos que el formulario de la web, `privacy: true`).

**Beauty Challenge** (sin sesión): `getChallenge` da preguntas, respuestas (foto o muestra de colores),
perfiles y reglas, con los puntos de cada respuesta. La app puede mostrar el resultado al momento y
confirmarlo con `getChallengeResult` (`{ "answers": { "estilo": "natural", … } }`, todas las preguntas).
Muestra siempre `rules` (no es un diagnóstico) y comparte `shareUrl` del perfil, nunca las respuestas.

**Beauty Advisor** (sin sesión): `getAdvisor` da el saludo, las sugerencias, el aviso de privacidad
(muéstralo siempre junto al campo de texto) y `aiAvailable`. Para preguntar, `askAdvisor` con el
historial reciente que guarda la app en memoria (`{ "messages": [{ "role": "user", "text": "…" }] }`,
máx. 12, el último de la persona). La respuesta trae `reply` (texto plano, puede tener saltos de
línea), `mode` (`ai` o `fallback`: muestra «modo básico» si es `fallback`) y `links`: rutas de
la web (`/reservar?servicio=balayage`) que la app traduce a su pantalla de reserva con ese servicio.
No guardes las conversaciones fuera de la sesión de la app.

## 5. Qué no debe hacer la app

- Calcular horas libres, niveles, beneficios o plazos de anulación: los da el servidor.
- Guardar datos personales fuera del almacenamiento seguro, o el código de acceso.
- Mostrar `message` de error tal cual (salvo los de `details.issues` en `VALIDATION_FAILED`).
- Ofrecer funciones del panel del salón: la administración es solo web (decisión D2 de E-021).

## Versionado

Los cambios incompatibles irían en `/api/v2`, manteniendo v1 mientras haya versiones de la app que
la usen. La Fase 6 añadió el Beauty Challenge y la 7, el Beauty Advisor.
