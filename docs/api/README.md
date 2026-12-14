# API REST de ELVOREA (v1)

API pública para la app móvil de clientes (decisión E-021). Vive en el mismo proyecto Next.js que la
web (`src/app/api/v1/`) y reutiliza sus servicios: la web y la app aplican exactamente las mismas
reglas.

- **Contrato**: [`openapi.json`](openapi.json) (OpenAPI 3.1), generado desde los esquemas Zod de
  `src/modules/api/v1/contract.ts` con `npm run docs:api`. No se edita a mano: una prueba falla si
  no coincide con el código.
- **Guía para Flutter**: [`../flutter/README.md`](../flutter/README.md).

## Arquitectura

| Pieza                                    | Responsabilidad                                                     |
| ---------------------------------------- | ------------------------------------------------------------------- |
| `src/app/api/v1/**/route.ts`             | Solo conectan cada ruta con su operación                            |
| `src/modules/api/http.ts`                | `apiRoute`: `X-Request-Id`, token Bearer, JSON con límite, errores  |
| `src/modules/api/errors.ts`              | Catálogo de códigos de error (fuente única)                         |
| `src/modules/api/v1/contract.ts`         | Esquemas de peticiones y respuestas                                 |
| `src/modules/api/v1/handlers.ts`         | Traducen entre HTTP y los servicios existentes, sin reglas propias  |
| `src/modules/api/v1/openapi.ts`          | Lista de operaciones y generación del contrato y de `errores.md`    |
| `src/modules/account/account-service.ts` | Reglas de «Mi cuenta», compartidas con las Server Actions de la web |

## Operaciones

| Operación                           | `operationId`        | Sesión |
| ----------------------------------- | -------------------- | ------ |
| `GET /salon`                        | `getSalon`           |        |
| `GET /services`                     | `listServices`       |        |
| `GET /professionals`                | `listProfessionals`  |        |
| `GET /gallery`                      | `getGallery`         |        |
| `GET /club`                         | `getClubProgram`     |        |
| `POST /auth/code`                   | `requestLoginCode`   |        |
| `POST /auth/verify`                 | `verifyLoginCode`    |        |
| `POST /auth/sign-out`               | `signOut`            | Bearer |
| `GET /availability`                 | `getAvailability`    |        |
| `POST /bookings`                    | `createBooking`      | Bearer |
| `GET /me`                           | `getMe`              | Bearer |
| `PATCH /me`                         | `updateMe`           | Bearer |
| `DELETE /me`                        | `deleteMe`           | Bearer |
| `POST /me/appointments/{id}/cancel` | `cancelAppointment`  | Bearer |
| `POST /me/club`                     | `joinClub`           | Bearer |
| `DELETE /me/club`                   | `leaveClub`          | Bearer |
| `POST /contact`                     | `sendContactMessage` |        |
| `GET /challenge`                    | `getChallenge`       |        |
| `POST /challenge/result`            | `getChallengeResult` |        |

Cualquier otra ruta bajo `/api/v1` responde `404 NOT_FOUND` con el formato de error de la API.

## Seguridad

- Sin cookies: la app se identifica solo con `Authorization: Bearer`. En la base de datos se guarda
  únicamente la huella SHA-256 del token (misma tabla de sesiones que la web).
- Sin captcha en la app: límites propios y más estrictos (`app-customer-code:*`, `app-contact:*`),
  además de la espera de 60 s entre códigos. Atestación de la app prevista para la Fase 10.
- Cuerpos JSON de 16 KB como máximo y validados con Zod en el servidor.
- Respuestas privadas con `Cache-Control: no-store`; las públicas, caché corta compartida.
- Errores inesperados: se registran con su `requestId`, sin datos personales, y la respuesta no
  incluye detalles internos.

## Límites de peticiones (por IP salvo que se indique)

| Uso                       | Web (Turnstile)                  | App                              |
| ------------------------- | -------------------------------- | -------------------------------- |
| Pedir código              | 10 / 10 min                      | 5 / 10 min                       |
| Pedir código (por correo) | 5 / hora                         | 3 / hora                         |
| Verificar código          | 30 / 10 min                      | 20 / 10 min                      |
| Mensaje de contacto       | 5 / 10 min (3 / hora por correo) | 3 / 10 min (2 / hora por correo) |
| Disponibilidad y reservas | compartidos                      | compartidos                      |
| Beauty Advisor            | 20 / 10 min                      | 15 / 10 min                      |

## Versionado

En v1 solo se añaden campos, operaciones y valores de enumeraciones. Un cambio incompatible exige
`/api/v2`. La Fase 6 añadió el Beauty Challenge y la 7, el Beauty Advisor.
