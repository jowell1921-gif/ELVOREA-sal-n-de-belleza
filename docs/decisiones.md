# Registro de decisiones

Formato: `### E-NNN · Título`, con fecha, estado y motivo.

## Aprobadas

### E-001 · `.gitignore` heredado de Lowbit Kode

- **Fecha:** 2026-12-06 · **Estado:** Aprobada (instrucción expresa en `CLAUDE.md`)
- **Motivo:** mismas convenciones en los proyectos de Lowbit Kode. Excluye `.env*`, `CLAUDE.md`, `AGENTS.md`, `.claude/`, el cliente de Prisma generado y las copias de seguridad.

### E-002 · ELVOREA es un proyecto de demostración

- **Fecha:** 2026-12-06 · **Estado:** Aprobada
- **Motivo:** sirve para mostrar a futuros clientes el trabajo de Lowbit Kode. Todos los datos del negocio (precios, equipo, testimonios, dirección, contacto) son ficticios.
- **Reglas:** aviso fijo y visible en todas las páginas + nota en el pie. Datos centralizados en `src/content/`. El teléfono, el WhatsApp y la dirección no enlazan a números ni lugares reales (un número inventado podría pertenecer a una persona real).

### E-003 · Arquitectura de la Fase 0

- **Fecha:** 2026-12-06 · **Estado:** Aprobada
- Monolito modular Next.js 16 + Prisma + Supabase (PostgreSQL y Auth) + Upstash + Resend + Turnstile + Gemini. Detalle en `docs/fase-0-auditoria.md`.

### E-004 · Reservas con registro y correo de confirmación

- **Fecha:** 2026-12-06 · **Estado:** Aprobada
- **Motivo:** une la reserva y el Beauty Club en una sola identidad (el correo del cliente). El acceso se hace con un código enviado por correo (sin contraseña: nada que olvidar ni filtrar). Área «Mi cuenta» aprobada.

### E-005 · Solo español; dominio más adelante

- **Fecha:** 2026-12-06 · **Estado:** Aprobada
- Sin internacionalización. Hasta comprar el dominio, Resend solo entrega a la dirección de la cuenta: suficiente para desarrollo y demostraciones controladas.

### E-006 · Fase 1: animaciones con CSS, sin Motion todavía

- **Fecha:** 2026-12-06 · **Estado:** Aprobada (criterio de la Fase 0)
- **Motivo:** las apariciones al hacer scroll, la entrada del hero, los efectos hover y el menú se resuelven con CSS (animaciones guiadas por scroll como mejora progresiva) y `<dialog>` nativo. Coste en JavaScript ≈ 0. Motion se instalará cuando un componente interactivo lo necesite (reserva, juego, asesor).

### E-007 · Imágenes: registro central + manifiesto generado

- **Fecha:** 2026-12-06 · **Estado:** Aprobada (criterio de la Fase 0, C9)
- **Motivo:** cada imagen esperada se declara una sola vez en `src/content/images.ts`. El script `scripts/generate-image-manifest.mjs` (se ejecuta antes de `dev`, `build`, `test` y `typecheck`) lista los archivos que existen en `public/images/`. Si un archivo falta, se muestra un marcador de diseño de marca (no una fotografía simulada). Al copiar la imagen definitiva, aparece sin tocar código.

## Aprobadas en la Fase 2 (aprobadas el 2026-12-06)

### E-008 · La demo no se indexa por defecto

- **Fecha:** 2026-12-06
- **Motivo:** una web con un salón, precios y dirección ficticios no debe aparecer en Google como si fuera un negocio real (contradiría E-002 y podría confundir a quien busque una peluquería).
- **Cómo:** `NEXT_PUBLIC_ALLOW_INDEXING` (por defecto `false`). Con `false`, `robots.txt` bloquea todo y todas las páginas llevan `noindex`. El SEO técnico (metadatos, canónicas, sitemap, datos estructurados) está completo y se activa cambiando la variable.

### E-009 · Consentimiento de cookies propio y mapa con carga diferida

- **Fecha:** 2026-12-06
- **Motivo:** la web solo usa una cookie técnica (`elvorea_consent`) y un contenido externo (mapa de OpenStreetMap, que recibe la IP). No hace falta una plataforma de consentimiento de pago: un banner propio, sin dependencias, cumple la guía de la AEPD (aceptar, rechazar y configurar con el mismo peso; nada opcional activado por defecto; se puede cambiar desde el pie).
- **Mapa:** OpenStreetMap en lugar de Google Maps (sin clave, sin coste, sin cookies publicitarias). No se carga hasta que la persona lo permite en las cookies o pulsa «Cargar mapa». La CSP solo admite ese origen en `frame-src`.
- **Versión:** la cookie guarda la versión de la política; si cambia, se vuelve a preguntar.

### E-010 · El formulario de contacto valida pero no envía hasta la Fase 3

- **Fecha:** 2026-12-06
- **Motivo:** el envío real necesita servidor, protección antispam y correo (Fase 3). Simularlo iría contra el `CLAUDE.md`. El formulario valida con el mismo esquema Zod que usará el servidor y, al ser correcto, dice claramente que el mensaje **no** se ha enviado.
- **Sustituida en la Fase 3** por el envío real (E-013).

## Aprobadas en la Fase 3 (aprobadas el 2026-12-06)

### E-011 · La web pública sigue leyendo `src/content/` hasta la Fase 8

- **Fecha:** 2026-12-06
- **Motivo:** la base de datos ya contiene el catálogo, el equipo y el horario, pero todavía nadie puede editarlos desde el panel. Si las páginas públicas leyeran de PostgreSQL ahora, perderían la generación estática (más lenta, más consultas) y la web comercial dejaría de funcionar si Supabase se pausa (P-001), sin ganar nada a cambio.
- **Cómo:** `npm run db:seed` copia `src/content/` en la base de datos con funciones puras (`src/modules/setup/seed-data.ts`), así no hay datos duplicados a mano. Las reservas (Fase 4) leerán precios, duraciones y disponibilidad de la base de datos, que es la fuente que importa para no aceptar citas incoherentes. Cuando el panel permita editar el catálogo (Fase 8), los repositorios de `src/modules/` pasarán a leer la base de datos sin cambiar ningún componente.

### E-012 · Grupos de rutas: `(site)` para la web pública y `admin` aparte

- **Fecha:** 2026-12-06
- **Motivo:** el panel no debe heredar la cabecera, el pie, el botón de reserva ni el banner de cookies de la web pública. Con un grupo de rutas `(site)` cada zona tiene su propio layout y las URL no cambian.
- **Alternativa descartada:** `global-not-found` (experimental en Next 16). La página 404 raíz envuelve su contenido en `SiteShell`.

### E-013 · Contacto real: Turnstile, límites, deduplicación y registro de consentimiento

- **Fecha:** 2026-12-06
- **Antispam sin coste y sin cookies publicitarias:** Cloudflare Turnstile (gratuito) + campo trampa + límites por IP (5 / 10 min) y por correo (3 / hora) en Upstash Redis (memoria fuera de producción) + rechazo de envíos idénticos en 10 minutos. La CSP solo añade `challenges.cloudflare.com`.
- **RGPD:** cada mensaje guarda su prueba de consentimiento (versión de la política y huella HMAC de la IP, nunca la IP). El propietario puede borrar un mensaje y su consentimiento desde el panel (derecho de supresión).
- **Correo:** el aviso se envía con Resend. Si falla, el mensaje ya está guardado, se responde éxito y el error se registra sin datos personales; `notifiedAt` queda vacío para poder detectarlo.
- **Entornos:** «producción» es `VERCEL_ENV=production`. Ahí todos los servicios son obligatorios y la clave de prueba de Turnstile se rechaza al arrancar; en local y en CI se usan claves de prueba oficiales y versiones locales.

### E-014 · Panel con Supabase Auth, segundo factor obligatorio y permisos en la base de datos

- **Fecha:** 2026-12-06
- **Motivo:** mismo patrón probado en el proyecto de referencia. Contraseña + código TOTP (sesión `aal2`) para cualquier página o acción del panel. Que una cuenta exista en Supabase no basta: tiene que estar dada de alta y activa en `admin_users`, con rol `OWNER` o `STAFF`.
- **Control en el servidor:** `proxy.ts` solo redirige (comodidad); la protección real es `requireAdmin()`, que se ejecuta en cada página y en cada acción. Las cuentas se crean por línea de comandos (`npm run admin:user`) con la clave secreta de Supabase, que nunca sale del ordenador del administrador.

### E-015 · Prisma 7 y migraciones con `migrate diff`

- **Fecha:** 2026-12-06
- **Motivo:** Prisma 7.10 es la última versión estable (la 8 sigue en RC). Las migraciones se generan con `prisma migrate diff` (`npm run db:new-migration`) y se aplican con `migrate deploy`: `migrate dev` necesita una base temporal que no reproduce la migración de seguridad (RLS y retirada de permisos a los roles públicos de Supabase).
- **Restricciones en PostgreSQL, no solo en el código:** exclusión anti-solapamiento de citas (`btree_gist`), correos normalizados, rangos válidos y filas únicas de configuración. Dos peticiones simultáneas por el mismo hueco no pueden guardarse las dos.
- **Dependencia forzada:** `overrides` fija `effect` 3.22.6 dentro de `@prisma/config`, que traía una versión con una vulnerabilidad ReDoS de severidad alta. Revisar al actualizar Prisma.

## Aprobadas en la Fase 4 (aprobadas el 2026-12-07)

### E-016 · Acceso del cliente con código por correo, sistema propio

- **Fecha:** 2026-12-07 (opción «Sistema propio» elegida por el propietario).
- **Qué:** antes de confirmar la reserva, la persona recibe un código de 6 cifras en su correo. Al verificarlo se abre una sesión de 30 días en la cookie `elvorea_session` (HttpOnly, Secure, SameSite=Lax). La misma sesión servirá para «Mi cuenta» en la Fase 5.
- **Por qué no Supabase Auth para clientes:** Supabase ya se usa para el panel, con segundo factor obligatorio. Mezclar clientes y personal en el mismo directorio de usuarios complica los permisos y la limpieza RGPD. Además, los correos de Supabase usan su propio remitente y plantillas, y el plan gratuito limita sus envíos por hora. El sistema propio son dos tablas y un servicio pequeño, probado con pruebas unitarias y de base de datos.
- **Seguridad:** solo se guardan huellas. Los códigos se guardan como HMAC con `IP_HASH_SECRET` y el prefijo `login-code:`, así no hace falta un secreto nuevo y las huellas no se confunden con las de IP. Las sesiones se guardan como SHA-256 del token aleatorio de 32 bytes. Límites: el código caduca en 10 minutos, admite 5 intentos y hay 60 s entre envíos, además de límites por IP y por correo. Turnstile protege el envío del código. Los POST con cookie exigen que la cabecera Origin sea la de la web (protección CSRF).
- **El correo no viaja en la reserva:** el servidor usa el de la sesión verificada. Nadie puede reservar a nombre de otra persona.

### E-017 · Reglas de la reserva en la base de datos

- **Qué:** las citas web se crean como **pendientes** y el salón las confirma desde el panel; la persona recibe un correo al confirmarse o cancelarse. La disponibilidad se vuelve a calcular en el servidor al reservar. Se añade la restricción `appointments_customer_no_overlap`: una persona no puede tener dos citas activas que se solapen, aunque sean con profesionales distintos. La de profesionales ya existía desde E-015. Una clave de idempotencia evita duplicados por doble clic, y hay un máximo de 3 citas futuras activas por persona.
- **Sin preferencia de profesional:** se asigna quien tenga menos citas ese día y, a igualdad, el primero del equipo. Así se reparte el trabajo de forma predecible.
- **Transiciones de estado:** pendiente → confirmada o cancelada; confirmada → completada, no presentado o cancelada; completada ↔ no presentado (para corregir errores). Cancelada es definitiva. «Completada» y «no presentado» solo se permiten una vez empezada la cita: lo necesitará el Beauty Club (Fase 5), que cuenta visitas reales.
- **Cambios de estado concurrentes:** el cambio solo se aplica si el estado sigue siendo el que vio la persona del panel. Dos personas del equipo no pueden pisarse.
- **Variable renombrada:** `CONTACT_NOTIFICATION_EMAIL` pasa a llamarse `SALON_NOTIFICATION_EMAIL`, porque ahora también recibe los avisos de citas.
- **Buzón de pruebas:** `EMAIL_OUTBOX_DIR` guarda los correos en archivos para que las pruebas E2E lean el código. El entorno lo prohíbe en producción.

## Aprobadas en la Fase 5 (aprobadas el 2026-12-07)

### E-019 · Reglas del Beauty Club y del área «Mi cuenta»

- **D1 · Umbrales iniciales:** Essential desde la 1.ª visita completada, Premium con 4 y VIP con 8 visitas completadas en una ventana móvil de 12 meses. Todo es editable desde el panel.
- **D2 · Adhesión explícita:** se entra con el botón «Unirme al Beauty Club» en «Mi cuenta» y la aceptación queda registrada (consentimiento `CLUB_MEMBERSHIP`). Nadie entra de forma automática.
- **D3 · Anulación por el cliente:** hasta 24 horas antes de la cita (`customerCancellationHours`, configurable). Después, solo el salón.
- **D4 · Beneficios de partida en borrador:** los textos de la Home se cargan como borrador y solo los aprobados en el panel se publican. Ningún beneficio económico inventado.
- **D5 · `/beauty-club` con datos en vivo:** se genera desde la base de datos y se actualiza al guardar en el panel. Si la base no responde, la página muestra un aviso en lugar de fallar.
- **Cálculo:** el nivel se calcula en el servidor a partir de las citas `COMPLETED` dentro de la ventana; nunca se guarda ni se acepta del navegador. La **fecha de revisión** es el día en que dejaría de cumplirse el umbral del nivel actual si no hay visitas nuevas.

## Decididas fuera de fase

### E-018 · Scroll reveal escalonado con desenfoque (como lowbitkode.com)

- **Fecha:** 2026-12-07, a petición del propietario.
- **Qué:** los elementos con la clase `reveal` aparecen al entrar en pantalla: suben 28 px, pasan de transparentes a visibles y de borrosos (6 px) a nítidos, uno tras otro (90 ms entre elementos que entran a la vez). Las líneas de puntos de la carta se trazan de izquierda a derecha. Lo gestiona `ScrollReveal` con `IntersectionObserver`.
- **Por qué sustituye a la versión anterior:** la anterior usaba `animation-timeline: view()`, que solo animaba un desplazamiento y no funciona en Firefox. La nueva da el mismo efecto en todos los navegadores.
- **Sin coste de accesibilidad ni de rendimiento:** con «reducir movimiento» o sin JavaScript, todo se ve desde el principio. Lo que ya está en pantalla al cargar no se oculta (sin parpadeos ni efecto en el LCP). Sin dependencias nuevas.

## Pendientes

### P-001 · Pausa de Supabase Free por inactividad

- Propuesta: tarea programada diaria (Vercel Cron, incluido en el plan Hobby) que llama a `/api/health`, que hace una consulta real a la base de datos. Así el proyecto nunca acumula 7 días sin actividad. Se completa con una página de error elegante si la base no responde. Se implementa y verifica en la Fase 10, revisando antes las condiciones vigentes de Supabase y Vercel.

### P-002 · Borrado automático de los mensajes de contacto a los 12 meses

- La política de privacidad fija 12 meses como máximo. Hoy el propietario puede borrarlos a mano desde el panel. El borrado automático se añadirá a la misma tarea programada de P-001 (Fase 10).

### P-003 · Limpieza de códigos, sesiones caducadas y datos de reservas antiguos

- Los códigos y sesiones caducados ya no sirven (se comprueba la fecha), pero las filas quedan en la base. La política fija 12 meses desde la última cita para los datos de reserva (supresión o anonimización). Ambas limpiezas se añadirán a la tarea programada de P-001 (Fase 10).
