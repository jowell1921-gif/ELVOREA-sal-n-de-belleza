# ELVOREA — Estado del proyecto

_Última actualización: 2026-12-07_

## Fase actual

**Fase 5 — Beauty Club y «Mi cuenta»:** implementada y verificada; pendiente de aprobación del propietario. Decisión E-019 (D1–D5).

## Fases cerradas

- **Fase 0** (aprobada el 2026-12-06): auditoría, arquitectura y plan (`docs/fase-0-auditoria.md`). Decisiones E-001 a E-005.
- **Fase 1** (aprobada el 2026-12-06): configuración, sistema de diseño, layout y Home. Decisiones E-006 y E-007.
- **Fase 2** (aprobada el 2026-12-06): servicios, equipo, galería, contacto, legales, cookies y SEO. Decisiones E-008 a E-010.
- **Fase 3** (aprobada el 2026-12-07): PostgreSQL + Prisma, contacto real, panel con Supabase Auth + TOTP. Decisiones E-011 a E-015. Verificado con Supabase y Resend reales: cuenta de propietario creada y aviso de contacto recibido.
- **Fase 4** (aprobada el 2026-12-07): reservas con disponibilidad en servidor, acceso por código, correos y agenda en el panel. Decisiones E-016 y E-017.

## Fase 5: qué está hecho

| Área                                                                                                                                                                                                                                                         | Estado |
| ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------ | ------ |
| Migración `club_membership`: adhesión al club (`clubJoinedAt`), consentimiento `CLUB_MEMBERSHIP` y antelación para anular (`customerCancellationHours`, 24 h)                                                                                                | ✅     |
| Seed del club: programa (12 meses), niveles Essential 1 / Premium 4 / VIP 8 y 9 beneficios **en borrador**; nunca pisa lo editado en el panel                                                                                                                | ✅     |
| Cálculo del nivel puro y probado (`modules/club/membership.ts`): visitas completadas en ventana móvil, siguiente nivel, progreso y fecha de revisión. No se guarda: se recalcula siempre                                                                     | ✅     |
| `/mi-cuenta` (noindex): acceso con código, nivel y progreso, beneficios aprobados, próximas citas con anulación (hasta 24 h antes), historial, datos y fecha de nacimiento, unirse o salir del club, cerrar sesión y eliminar la cuenta (anonimización RGPD) | ✅     |
| Correos: anulación al cliente y al salón; subida de nivel al marcar una cita como completada                                                                                                                                                                 | ✅     |
| `/beauty-club` pública con datos vivos (regenerada al guardar en el panel y cada hora; aviso si la base de datos falla)                                                                                                                                      | ✅     |
| Panel `/admin/beauty-club` (solo propietario, `club:manage`): ventana, programa activo, antelación de anulación, niveles y beneficios (crear, editar, aprobar, eliminar). Nivel del cliente en el detalle de la cita                                         | ✅     |
| «Mi cuenta» en la cabecera y el menú móvil; política de privacidad ampliada (versión 2026-12-07.2)                                                                                                                                                           | ✅     |

## Verificación realizada (Fase 5)

- `typecheck`, `lint`, `format:check` y `build` sin errores. `/beauty-club` es estática con revalidación de 1 h; `/mi-cuenta` y el panel, dinámicas.
- `npm test`: 183 pruebas en 30 archivos (nivel, fecha de revisión, subida de nivel, validaciones del panel, datos de partida).
- `npm run test:db`: 34 pruebas contra PostgreSQL (anulación solo de citas propias y con antelación, adhesión con un solo consentimiento, eliminación de cuenta, visitas en ventana, beneficios publicados).
- `npm run test:e2e`: 145 superadas y 2 omitidas a propósito en móvil, tablet y escritorio: recorrido completo de «Mi cuenta» con código, club, anulación con correos, datos y eliminación; correo sin reservas; `/beauty-club` con axe; redirección de `/admin/beauty-club`.
- Revisión visual en escritorio y a 360 px, sin desbordamiento.

## Fase 4: qué está hecho

| Área                                                                                                                                                                                               | Estado |
| -------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- | ------ |
| Motor de disponibilidad en servidor: horario del salón y del profesional, citas, ausencias, cierres, antelación mínima, horizonte y cambio de hora (Europe/Madrid)                                 | ✅     |
| `/reservar`: asistente de 7 pasos (especialidad, servicio, profesional o «sin preferencia», día, hora, datos, confirmación) con resumen lateral, foco accesible y enlaces desde servicios y equipo | ✅     |
| Acceso del cliente con código de 6 cifras por correo y sesión de 30 días, sin contraseña (E-016)                                                                                                   | ✅     |
| `POST /api/bookings`: hora recalculada, precio y duración de la base de datos, idempotencia, límite de 3 citas futuras, sin solapes por profesional ni por cliente (restricciones de PostgreSQL)   | ✅     |
| Correos: código de acceso, solicitud recibida, aviso al salón, cita confirmada y cancelada                                                                                                         | ✅     |
| Panel: resumen con citas de hoy y solicitudes pendientes; agenda por día con búsqueda, filtro por estado y paginación; detalle con cambio de estado e historial (E-017)                            | ✅     |
| Política de privacidad y de cookies ampliadas (reservas, código, cookie de sesión); versión 2026-12-07                                                                                             | ✅     |

## Fase 3: qué está hecho

| Área                                                                                                                                                                                      | Estado |
| ----------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- | ------ |
| PostgreSQL 17 en Docker (desarrollo y pruebas) y Prisma 7 con el modelo completo: salón, horarios, catálogo, equipo, clientes, citas, Beauty Club, panel, contacto y consentimientos      | ✅     |
| Migraciones: exclusión de citas solapadas, restricciones de datos, RLS y permisos retirados a los roles públicos de Supabase                                                              | ✅     |
| Seed idempotente desde `src/content/` (E-011): 9 categorías, 16 servicios, 5 profesionales con horario                                                                                    | ✅     |
| Piezas de servidor compartidas: entorno validado, límites de peticiones (Upstash o memoria), Turnstile, correo (Resend o consola), huellas HMAC, registro de errores sin datos personales | ✅     |
| `POST /api/contact`: validación, campo trampa, Turnstile, límites por IP y correo, deduplicación, consentimiento guardado y aviso por correo (E-013)                                      | ✅     |
| Formulario de contacto con envío real, estados de carga, error y éxito, y aviso de demo                                                                                                   | ✅     |
| Política de privacidad y de cookies actualizadas con el tratamiento real (datos, base jurídica, plazo, proveedores, Turnstile)                                                            | ✅     |
| Panel `/admin` (E-014): acceso con contraseña + TOTP, resumen, bandeja de mensajes (estados, búsqueda, paginación), detalle, borrado RGPD (solo propietario) y cambio de contraseña       | ✅     |
| `npm run admin:user` para crear y gestionar cuentas del panel                                                                                                                             | ✅     |
| Web pública separada del panel con grupos de rutas (E-012)                                                                                                                                | ✅     |
| CI con PostgreSQL: pruebas de base de datos y E2E contra una base efímera                                                                                                                 | ✅     |
| Documentación: decisiones E-011 a E-015 y P-002, README (instalación y panel), ARCHITECTURE, `.env.example`                                                                               | ✅     |

## Verificación realizada (Fase 4)

- `npm run typecheck`, `npm run lint`, `npm run format:check` y `npm run build`: sin errores. `/reservar` es estática; la disponibilidad y la reserva van por la API.
- `npm test`: 165 pruebas en 26 archivos. Cubren disponibilidad (cambio de hora incluido), pasos del asistente, transiciones de estado, servicio y rutas de reserva, código de acceso y sesión, correos (escapado, aviso de demo) y entorno.
- `npm run test:db`: 26 pruebas contra PostgreSQL real. Cubren reserva en transacción, **dos reservas simultáneas: solo una se guarda**, una persona no puede tener dos citas a la vez, idempotencia, códigos de un solo uso, sesiones caducadas, agenda del panel y cambio de estado sin pisarse.
- `npm run test:e2e`: 133 superadas y 2 omitidas a propósito, en móvil, tablet y escritorio. Incluyen la reserva completa en navegador con Turnstile de prueba y el código leído del buzón de pruebas, la segunda reserva sin código, axe en los pasos, ausencia de desbordamiento, el rechazo de la API sin sesión o desde otra web y las redirecciones de `/admin/citas`.
- Revisión visual de `/reservar` en móvil y escritorio, sin errores de consola. Corregido durante la revisión: el botón flotante «Reservar» tapaba el calendario en móvil; ya no aparece en esa página.
- `npm audit`: 0 vulnerabilidades.

## Problemas conocidos y limitaciones

- **Correo:** sin `RESEND_API_KEY` los correos (también el código de acceso) solo se muestran en la consola. Sin dominio propio, Resend solo entrega a la dirección de la cuenta (E-005).
- **Borrado automático de mensajes a los 12 meses:** manual por ahora; automático con la tarea programada de la Fase 10 (P-002).
- **Pausa de Supabase Free:** pendiente (P-001, Fase 10). Con E-011 la web pública no se ve afectada; el contacto y el panel sí.
- **Imágenes:** 14 de 31 integradas (hero, salón, Beauty Club, 5 portadas de servicio y 6 piezas de galería; algunas repetidas a la espera de más imágenes). El resto muestra el marcador de diseño (`IMAGE_ASSETS.md`, apartado «Estado de entrega»).
- **Datos legales del titular:** pendientes en `src/content/legal.ts`. Los textos legales conviene que los revise un profesional antes de usarlos en un negocio real.
- **Lighthouse:** aún no medido formalmente (Fase 9).
- **Beauty Challenge:** página «en preparación» (Fase 6).
- **Beneficios del Beauty Club:** todos en borrador hasta que el propietario los apruebe en el panel; mientras, la web dice «El salón está preparando los beneficios».
- **Cambio de correo de la cuenta:** no se ofrece (el correo es la identidad, E-004); se pide al salón.
- **Limpieza de códigos, sesiones caducadas y reservas antiguas:** pendiente de la tarea programada (P-003, Fase 10).
- **Gestión de servicios, profesionales, horarios y cierres desde el panel:** Fase 8. Hasta entonces se editan en `src/content/` y se cargan con `npm run db:seed`.
- **Cambiar la hora de una cita:** se anula y se reserva otra (o se pide al salón); no hay reprogramación directa.
- **Docker Desktop en Windows:** si deja de responder, cerrar sus procesos, ejecutar `wsl --shutdown` y volver a abrirlo.
- **Git:** repositorio en GitHub (`jowell1921-gif/ELVOREA-sal-n-de-belleza`), rama `main`.

## Próximos pasos

1. Aprobación de la Fase 5 por el propietario (y aprobar en el panel los beneficios que quiera publicar).
2. Opcional antes de producción: claves de Upstash y Turnstile; dominio propio para que los correos lleguen a cualquier dirección.
3. Fase 6: Beauty Challenge.
