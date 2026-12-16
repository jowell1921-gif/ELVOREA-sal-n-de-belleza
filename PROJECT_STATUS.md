# ELVOREA — Estado del proyecto

_Última actualización: 2026-12-15_

## Fase actual

**Fase 10 — Preparación para producción**: en curso (plan aprobado; E-032). Hecho: Sentry, `vercel.json`, scripts de producción, guía `docs/despliegue.md` (dominio elvorea.online), cuentas y variables de producción, base de Supabase migrada y con el contenido de partida, acceso del propietario al panel y primer despliegue en Vercel Pro (`elvorea-omega.vercel.app`, `check:deploy` sin fallos). Ventana de aviso de demostración al entrar (E-033). Falta: conectar el dominio, verificarlo en Resend, la tarea programada (P-001 a P-003), prueba real de reserva y medida con PageSpeed Insights.

## Fases cerradas

- **Fase 0** (aprobada el 2026-12-06): auditoría, arquitectura y plan (`docs/fase-0-auditoria.md`). Decisiones E-001 a E-005.
- **Fase 1** (aprobada el 2026-12-06): configuración, sistema de diseño, layout y Home. Decisiones E-006 y E-007.
- **Fase 2** (aprobada el 2026-12-06): servicios, equipo, galería, contacto, legales, cookies y SEO. Decisiones E-008 a E-010.
- **Fase 3** (aprobada el 2026-12-07): PostgreSQL + Prisma, contacto real, panel con Supabase Auth + TOTP. Decisiones E-011 a E-015. Verificado con Supabase y Resend reales: cuenta de propietario creada y aviso de contacto recibido.
- **Fase 4** (aprobada el 2026-12-07): reservas con disponibilidad en servidor, acceso por código, correos y agenda en el panel. Decisiones E-016 y E-017.
- **Fase 5** (aprobada el 2026-12-14): Beauty Club y «Mi cuenta». Decisiones E-018 y E-019.
- **Fase 5B** (aprobada el 2026-12-14): API `/api/v1` para la app móvil, fotos en todos los huecos y en alta definición. Decisiones E-020 a E-023.
- **Fase 7** (aprobada el 2026-12-14): Beauty Advisor con Gemini (nivel gratuito) y modo básico, widget «Elvorea IA» y operaciones en `/api/v1` (E-029).
- **Fase 8** (aprobada el 2026-12-15): panel administrativo completo (dashboard, clientes, servicios, profesionales, horarios, configuración y usuarios). La web pública lee de la base de datos. Decisión E-030.
- **Fase 9** (aprobada el 2026-12-15): auditoría final (pruebas, seguridad, SEO, accesibilidad, responsive y rendimiento). Informe en `docs/fase-9-auditoria.md`. Decisión E-031.
- **Fase 6** (aprobada el 2026-12-14): Beauty Challenge (E-024) y ajustes de diseño del propietario: fotos de la Home, tipografía Fraunces, logotipo en oro, sello giratorio, «Inicio», fusión de Barbería, hero «fila de espejos» provisional y óvalo dorado en los botones (E-025 a E-028).

## Fase 8: qué está hecho

| Área                                                                                                                                             | Estado |
| ------------------------------------------------------------------------------------------------------------------------------------------------ | ------ |
| Web pública desde la base de datos (`getSiteData`), regenerada al guardar en el panel y cada hora, con respaldo en `src/content/` (D1)           | ✅     |
| Resumen: citas de hoy y próximos 7 días, pendientes, visitas por semana (gráfico SVG con tabla), servicios más reservados y clientes que repiten | ✅     |
| Clientes: búsqueda por nombre, correo o teléfono; ficha con citas, visitas, nivel del club y consentimientos; supresión RGPD (propietario)       | ✅     |
| Servicios y categorías: alta, edición, profesionales asignados, desactivar o borrar según historial (D2)                                         | ✅     |
| Profesionales: datos, servicios, horario semanal con jornada partida y ausencias                                                                 | ✅     |
| Horarios: horario comercial y días de cierre, con aviso de citas afectadas                                                                       | ✅     |
| Configuración: contacto y ubicación, reglas de reserva y datos legales del titular                                                               | ✅     |
| Usuarios del panel: rol y acceso, sin poder quitarse permisos uno mismo y con un propietario siempre activo                                      | ✅     |
| Permisos por sección comprobados en el servidor en cada página y acción                                                                          | ✅     |

## Fase 7: qué está hecho

| Área                                                                                                                                                                        | Estado |
| --------------------------------------------------------------------------------------------------------------------------------------------------------------------------- | ------ |
| Servicio del asistente (`src/modules/advisor/`): validación, límite por IP, presupuesto diario, ocultación de datos personales, filtro de salud, Gemini y modo básico       | ✅     |
| Contexto del negocio generado desde la carta, el horario y el Beauty Club (solo beneficios aprobados); el salón se presenta como demostración                               | ✅     |
| Cliente REST de Gemini (sin SDK, clave solo en el servidor), con tiempo límite y clasificación de fallos (cuota, bloqueo, caída, configuración)                             | ✅     |
| Modo básico con respuestas predefinidas y datos reales cuando no hay clave, se agota la cuota o Gemini falla                                                                | ✅     |
| Widget flotante en toda la web pública: apertura animada, mensajes diferenciados, escribiendo…, sugerencias, estado de conexión, errores con reintento, aviso de privacidad | ✅     |
| Home: preguntas de ejemplo que abren el asistente y botón «Hablar con el Beauty Advisor» (adiós a «Próximamente»)                                                           | ✅     |
| Política de privacidad ampliada (versión 2026-12-14.1): Beauty Advisor y Google como proveedor                                                                              | ✅     |
| API: `getAdvisor` y `askAdvisor` (contrato regenerado, prueba de la app ampliada)                                                                                           | ✅     |

**IA activa en local** con la clave gratuita del propietario (`GEMINI_API_KEY` en `.env.local`, proyecto sin facturación). Prueba manual: `npm run advisor:smoke -- "pregunta"`. Sin clave, el asistente funciona en modo básico. En producción habrá que añadir la clave en Vercel (Fase 10).

## Verificación realizada (Fase 7)

- `npm test`: 221 pruebas (nuevas: salvaguardas, contrato, conocimiento del salón, modo básico, limpieza de respuestas, servicio con Gemini simulado —cuota, presupuesto, límite por IP, datos personales— y cliente REST de Gemini).
- `npm run test:e2e` (2 procesos): 168 superadas y 6 omitidas a propósito en móvil, tablet y escritorio. Nuevas: conversación en modo básico con axe, enlace a la reserva, respuesta fija de salud, Escape y foco, error sin conexión con «Reintentar», preguntas de la Home y rechazo de otro origen; la prueba de la app cubre `getAdvisor` y `askAdvisor`.
- Revisión visual en escritorio (1440) y móvil (360). Corregidos: foco al cerrar en móvil, foco tras usar una sugerencia y estado de conexión que ocupaba dos líneas en móvil.
- Tipos, lint y formato sin errores. Gemini con clave real: probado (precios correctos, no inventa descuentos ni huecos y no revela sus instrucciones).

## Fase 6: qué está hecho

| Área                                                                                                                                                       | Estado |
| ---------------------------------------------------------------------------------------------------------------------------------------------------------- | ------ |
| `/beauty-challenge`: portada, 6 preguntas visuales (fotos y muestras de color), barra de progreso, «Atrás» que conserva lo elegido y transiciones animadas | ✅     |
| Resultado: perfil, «por qué te ha salido», 3 servicios de la carta con precio, duración y enlace a la reserva con el servicio elegido                      | ✅     |
| Compartir: menú nativo en móvil o copiar enlace; páginas públicas por perfil con imagen para redes                                                         | ✅     |
| Reglas publicadas en la página; motor de cálculo único para web, API y pruebas                                                                             | ✅     |
| Invitación al juego en la Home                                                                                                                             | ✅     |
| API: `getChallenge` y `getChallengeResult` (contrato regenerado, prueba de la app ampliada)                                                                | ✅     |

## Verificación realizada (Fase 6)

- `npm test`: 200 pruebas (nuevas: motor de cálculo, integridad del contenido, las 2.304 combinaciones de respuestas y huecos de imagen).
- `npm run test:e2e` (2 procesos): 150 superadas y 6 omitidas a propósito en móvil, tablet y escritorio. Incluye la partida completa con axe, compartir, la página de perfil, la Home y la API (ninguna operación sin probar).
- Revisión visual en escritorio: portada del juego, preguntas con fotos y con colores, resultado. Corregido un titular de resultado que desbordaba en escritorio y la posición de la pantalla tras cada respuesta.

## Fase 5B: qué está hecho

| Área                                                                                                                                                                                                                  | Estado |
| --------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- | ------ |
| API REST `/api/v1` con 17 operaciones: salón, catálogo, profesionales, galería, club, acceso por código, disponibilidad, reserva con `Idempotency-Key`, «Mi cuenta» (perfil, anulación, club, eliminación) y contacto | ✅     |
| Formato único de error con catálogo de códigos, `X-Request-Id`, `Retry-After` y 404 propio para rutas desconocidas                                                                                                    | ✅     |
| Acceso de la app con token Bearer; canal `app` sin captcha y con límites más estrictos (la web sigue con Turnstile)                                                                                                   | ✅     |
| Lógica de «Mi cuenta» extraída a `account-service.ts`, compartida por la web y la API                                                                                                                                 | ✅     |
| Contrato `docs/api/openapi.json` y `docs/flutter/errores.md` generados desde el código (`npm run docs:api`), con prueba de sincronía                                                                                  | ✅     |
| Guía `docs/flutter/` (integración, reglas de negocio y ejemplos reales enmascarados)                                                                                                                                  | ✅     |
| Prueba de consumidor independiente (`tests/e2e/api-v1.spec.ts`): todas las operaciones validadas con ajv contra el contrato                                                                                           | ✅     |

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

## Verificación realizada (Fase 5B)

- `typecheck`, `lint` y `format:check` sin errores.
- `npm test`: 192 pruebas en 31 archivos (nuevas, además de las de imágenes de E-023: canal sin captcha en acceso y contacto, sincronía del contrato, una ruta por operación).
- `npm run test:db`: 34 pruebas (las de «Mi cuenta» siguen pasando tras extraer el servicio).
- `npm run test:e2e` (2026-12-14, con 2 procesos para no agotar la memoria del equipo): 141 superadas y 6 omitidas a propósito, en móvil, tablet y escritorio. Incluye la prueba de consumidor de la API (todas las operaciones validadas contra el contrato), que solo se ejecuta en escritorio.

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
- **Imágenes:** todos los huecos tienen foto (E-022), todas en `public/images/gallery/`: 6 generadas con IA (`clienta-gafas-salon`, ahora en el mosaico y la galería, muestra logotipos de Nike y Apple, por decisión del propietario) y 9 de Pexels. Fotos de Pexels en alta definición (3200 px, E-023); las generadas con IA solo existen a 1456 px. Orden de fotos de la Home y titulares en Fraunces: E-025.
- **Hero provisional (E-027):** «Entra como eres. Sal como quieras.» con tres espejos en arco; óvalo dorado al pasar el ratón por todos los botones.
- **Marca y carta (E-026):** logotipo ELVOREA en oro pulido con reflejo animado; sello giratorio con la «E» en el hero; «Inicio» en la navegación; «Barbería» fusionada con Peluquería masculina (8 categorías). En una base de datos ya sembrada, `npm run db:seed` mueve los dos servicios de barba y borra la categoría vacía.
- **Equipo:** sección y página retiradas (E-020); los profesionales siguen en la reserva.
- **Datos legales del titular:** pendientes; se completan en «Configuración» del panel (E-030). Los textos legales conviene que los revise un profesional antes de usarlos en un negocio real.
- **Lighthouse (Fase 9):** accesibilidad 100 en todas las páginas; rendimiento entre 67 y 87 en este equipo (CPU calibrada), por debajo del objetivo de 90. Se volverá a medir con PageSpeed Insights sobre el despliegue real (Fase 10). Detalle en `docs/fase-9-auditoria.md`.
- **Beauty Advisor:** sin `GEMINI_API_KEY` responde en modo básico. El límite diario es por instancia si no hay Upstash (en producción se comparte con Upstash).
- **Beauty Challenge:** las respuestas reutilizan fotos de otras secciones (D1); se pueden sustituir hueco a hueco (`challenge.*` en el registro de imágenes).
- **Beneficios del Beauty Club:** todos en borrador hasta que el propietario los apruebe en el panel; mientras, la web dice «El salón está preparando los beneficios».
- **Cambio de correo de la cuenta:** no se ofrece (el correo es la identidad, E-004); se pide al salón.
- **Limpieza de códigos, sesiones caducadas y reservas antiguas:** pendiente de la tarea programada (P-003, Fase 10).
- **Panel sin pruebas E2E con sesión:** en las pruebas el acceso de Supabase es ficticio, así que el E2E solo comprueba que las rutas del panel exigen sesión; la lógica del panel se prueba contra PostgreSQL real (`tests/db/admin.test.ts`).
- **Fotos de la carta y del equipo:** se eligen del registro de imágenes; subir fotos nuevas desde el panel no está incluido (se añaden en `public/images/` y en `IMAGE_ASSETS.md`).
- **Cambiar la hora de una cita:** se anula y se reserva otra (o se pide al salón); no hay reprogramación directa.
- **Docker Desktop en Windows:** si deja de responder, cerrar sus procesos, ejecutar `wsl --shutdown` y volver a abrirlo.
- **App móvil:** la app no usa captcha; la atestación (Play Integrity / App Attest) queda para la Fase 10. El token de la app no se renueva: a los 30 días se pide un código nuevo.
- **Git:** repositorio en GitHub (`jowell1921-gif/ELVOREA-sal-n-de-belleza`), rama `main`.

## Próximos pasos

1. Fase 10: preparación para producción (despliegue, variables de entorno, migraciones, monitorización y medida de rendimiento con PageSpeed Insights).
2. Aprobar en el panel los beneficios del Beauty Club que se quieran publicar.
3. Opcional antes de producción: claves de Upstash y Turnstile; dominio propio para que los correos lleguen a cualquier dirección.
4. App Flutter (proyecto aparte) sobre `docs/api/openapi.json` y `docs/flutter/`.
