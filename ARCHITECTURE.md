# ELVOREA — Arquitectura

Resumen vivo de la arquitectura. El razonamiento completo está en `docs/fase-0-auditoria.md` y las decisiones, en `docs/decisiones.md`.

## Visión general

Una sola aplicación **Next.js 16 (App Router)** organizada por **módulos de dominio**. Las páginas públicas son Server Components generados de forma estática. Solo envían JavaScript los componentes que necesitan interacción: menú móvil, banner y ajustes de cookies, filtros y visor de la galería, mapa con carga diferida y formulario de contacto.

## Capas

```
src/app/         Rutas. (site)/ web pública con SiteShell; admin/ panel; api/ Route Handlers.
                 Sin lógica de negocio.
src/components/  Presentación: ui/ (primitivas), layout/, home/, media/, salon/, brand/,
                 services/, gallery/, contact/, consent/, legal/, seo/, booking/, admin/
src/modules/     Dominio: catalog, team, gallery, consent, contact, booking, customer-auth, admin,
                 setup. Repositorios,
                 servicios con dependencias inyectadas, esquemas de API y acceso a la base de datos.
src/content/     Contenido de la demo (ficticio, E-002) y sus esquemas Zod. Fuente única.
src/config/      Configuración de la aplicación (rutas y navegación).
src/lib/         Utilidades transversales (formato, imágenes, fuentes, entorno, SEO, mapas).
  server/        Solo servidor: entorno secreto, Prisma, límites, Turnstile, correo, huellas, errores.
  supabase/      Clientes de Supabase Auth (servidor y proxy).
src/proxy.ts     Refresca la sesión y redirige /admin al acceso (comodidad, no seguridad).
prisma/          Esquema, migraciones SQL y seed.
src/generated/   Archivos generados (manifiesto de imágenes, cliente de Prisma). No se versiona.
```

**Regla de dependencias:** `app → components → modules → content`. Los componentes no importan `src/content/catalog` ni `src/content/team` directamente: pasan por los repositorios de `src/modules/`. Así, en la Fase 3 los datos pueden salir de PostgreSQL sin cambiar ningún componente.

## Contenido y validación

Cada archivo de `src/content/` se valida con Zod al cargarse. Si un dato es inválido, la compilación falla antes de que el error llegue a la web. Las pruebas de `src/content/content.test.ts` comprueban además las referencias cruzadas (servicio → categoría, profesional, imagen).

## Imágenes (E-007)

`src/content/images.ts` (lo esperado) + `src/generated/image-manifest.json` (lo que existe, generado por `scripts/generate-image-manifest.mjs`) → `resolveImage()` → `<SalonImage>`, que muestra la foto con `next/image` o un marcador de diseño si todavía no existe.

## Rutas pendientes

`src/config/routes.ts` declara todas las secciones. Las que aún no están construidas (`ready: false`) las sirve `src/app/[section]/page.tsx` como páginas «en preparación», sin indexar. Así no hay enlaces rotos. Al construir una sección se crea su carpeta propia, que tiene prioridad sobre la ruta dinámica.

## Diseño

- Tokens en `src/app/globals.css` (`@theme` de Tailwind 4): colores, tipografía fluida y animaciones.
- Motivo de marca: el **espejo en arco** (`.arch`).
- Movimiento solo con CSS (E-006), siempre dentro de `prefers-reduced-motion: no-preference`.

## SEO (Fase 2)

- Metadatos por página con `buildPageMetadata()` (`src/lib/seo.ts`): título, descripción, canónica y Open Graph.
- Datos estructurados (`src/lib/structured-data.ts`): `BeautySalon` con dirección, horario y catálogo de servicios (Home y Contacto) y `BreadcrumbList` en cada página interior. Se serializan escapando `<`.
- `sitemap.xml` y `robots.txt` los generan `src/app/sitemap.ts` y `src/app/robots.ts`. El sitemap excluye las secciones en preparación y las páginas legales con datos pendientes.
- **Indexación desactivada por defecto** (E-008, `NEXT_PUBLIC_ALLOW_INDEXING`).

## Cookies y contenido externo (Fase 2, E-009)

`src/modules/consent/` guarda la decisión en la cookie técnica `elvorea_consent` (versionada y validada con Zod). `useConsent()` la expone a los componentes de cliente con `useSyncExternalStore`. El mapa de `/contacto` solo se carga con consentimiento o tras pulsar «Cargar mapa».

## Textos legales (Fase 2)

Los datos del titular se editan en «Configuración» del panel (E-030); `src/content/legal.ts` es el respaldo (`null` = pendiente) y `src/content/legal-texts.ts`, los textos. Los datos que faltan se muestran resaltados como «[Pendiente: …]» y las páginas legales no se indexan hasta completarlos. Nunca se inventan datos legales.

## Backend (Fase 3)

**Patrón de cada funcionalidad** (p. ej. `src/modules/contact/`):

```
*-api.ts         Esquemas Zod de la petición y la respuesta (compartidos con el cliente)
*-service.ts     Reglas de negocio puras; recibe repositorio, correo, límites… como dependencias
*-repository.ts  Acceso a PostgreSQL con Prisma
*-http.ts        Controles de transporte (origen, tipo, tamaño) y traducción a HTTP
server.ts        Raíz de composición: conecta las piezas reales (server-only)
```

Así el servicio se prueba sin red ni base de datos, y el repositorio se prueba contra PostgreSQL real.

**Base de datos:** PostgreSQL (Docker en local, Supabase en producción) con Prisma 7 y `@prisma/adapter-pg`. Las reglas críticas también están en la base de datos (E-015): exclusión de citas solapadas, correos normalizados, rangos válidos. RLS activado y permisos retirados a `anon`/`authenticated` en todas las tablas: la API pública de Supabase no puede leerlas; solo el servidor, con su conexión directa.

**Errores:** `reportError()` registra el paso y los identificadores, nunca datos personales. Las respuestas al navegador solo contienen un estado.

## Reservas (Fase 4, E-016 y E-017)

```
modules/booking/
  zoned-time.ts           Fechas locales (YYYY-MM-DD) y minutos ↔ instantes UTC en Europe/Madrid (cambio de hora incluido)
  availability.ts         Motor de disponibilidad puro: horario del salón ∩ horario del profesional − citas − ausencias
  appointment-status.ts   Estados y transiciones permitidas (compartido por el panel y el servicio)
  booking-wizard-state.ts Reductor de los 7 pasos del asistente (puro, probado)
  booking-api / -service / -repository / -http / server.ts   Mismo patrón que contacto
modules/customer-auth/    Código por correo y sesión del cliente (cookie elvorea_session)
modules/admin/appointments/  Agenda del panel: listado, detalle y cambio de estado con historial
```

**Flujo:** el navegador consulta `GET /api/bookings/availability` (un mes cada vez). Al confirmar: `POST /api/customer/code` (Turnstile) → `POST /api/customer/verify` (abre la sesión) → `POST /api/bookings`. El servidor vuelve a calcular la hora, toma precio y duración de la base de datos y crea, en una transacción, la ficha del cliente, la cita pendiente, el historial y el consentimiento. Las restricciones de PostgreSQL resuelven las carreras: de dos reservas simultáneas, una recibe «hora ocupada».

**Catálogo (E-030):** desde la Fase 8 la web pública lee salón, carta, equipo y datos legales de la base de datos con `getSiteData()` (`src/modules/site/`). Las páginas son estáticas y se regeneran al guardar en el panel y cada hora; si la base de datos falla, se publica `src/content/` como respaldo. Los repositorios de `src/modules/catalog` y `team` reciben esa instantánea.

## Beauty Club y «Mi cuenta» (Fase 5, E-019)

```
content/club.ts             Niveles y beneficios DE PARTIDA (solo para el seed y la Home)
modules/club/membership.ts  Cálculo puro del nivel: ventana móvil, siguiente nivel, progreso, fecha de revisión
modules/club/tier-change.ts ¿Esta visita completada sube de nivel? (correo de subida)
modules/club/club-repository.ts / server.ts   Programa, niveles, beneficios y visitas completadas
modules/account/            Repositorio, Server Actions y sesión de «Mi cuenta»
modules/admin/club/         Esquemas y Server Actions del panel del club (permiso club:manage)
```

El nivel nunca se guarda: se calcula en cada consulta a partir de las citas COMPLETED (solo las marca el salón), así el navegador no puede alterarlo. Las acciones de «Mi cuenta» leen el correo de la sesión verificada (cookie `elvorea_session`), nunca del formulario. `/beauty-club` se regenera con `revalidatePath` al guardar en el panel.

## API para la app móvil (`/api/v1`, Fase 5B, E-021)

```
app/api/v1/**/route.ts      Solo conectan cada ruta con su operación
modules/api/http.ts         apiRoute: X-Request-Id, token Bearer, JSON con límite y formato único de error
modules/api/errors.ts       Catálogo de códigos de error (fuente única del servidor, el contrato y la guía)
modules/api/v1/contract.ts  Esquemas Zod de peticiones y respuestas
modules/api/v1/handlers.ts  Traducción HTTP ↔ servicios existentes (sin reglas propias)
modules/api/v1/openapi.ts   Lista de operaciones; genera docs/api/openapi.json y docs/flutter/errores.md
modules/account/account-service.ts   Reglas de «Mi cuenta», compartidas por las Server Actions y la API
modules/challenge/challenge-engine.ts Cálculo puro del Beauty Challenge (navegador, API y pruebas)
modules/challenge/challenge-repository.ts  Preguntas, perfiles y servicios recomendados listos para la interfaz
```

La app se identifica con `Authorization: Bearer` (misma tabla de sesiones que la web, sin cookies). Los servicios de acceso y contacto tienen dos canales: `web` (con Turnstile) y `app` (sin captcha, con límites más estrictos). Las fases 6 (Beauty Challenge) y 7 (Beauty Advisor) añadieron sus operaciones a v1; los cambios incompatibles irían en v2.

## Beauty Advisor (Fase 7, E-029)

```
content/advisor.ts                 Saludo, sugerencias y avisos
modules/advisor/advisor-api.ts     Contrato compartido (widget, ruta web y API de la app)
modules/advisor/advisor-guard.ts   Oculta datos personales y detecta preguntas de salud
modules/advisor/advisor-knowledge.ts  Contexto del salón desde la carta, el horario y el club
modules/advisor/advisor-prompt.ts  Instrucciones del modelo, limpieza del texto y enlaces de la carta
modules/advisor/advisor-fallback.ts  Modo básico: respuestas predefinidas con reglas fijas
modules/advisor/gemini-client.ts   Llamada REST a Gemini (solo servidor)
modules/advisor/advisor-service.ts Orquestación: validar → limitar → proteger → Gemini o modo básico
modules/advisor/server.ts          Composición (límites web/app, presupuesto diario, clave)
components/advisor/                Widget flotante y botones que lo abren
```

La conversación no se guarda: el navegador envía el historial reciente en cada petición. Gemini solo
se llama desde el servidor, así que la CSP no cambia.

## Panel (`/admin`, E-014)

Supabase Auth con contraseña + TOTP. `requireAdmin(permiso)` comprueba en cada página y acción: sesión `aal2`, alta activa en `admin_users` y permiso del rol (`src/modules/admin/access.ts`). Cabeceras `noindex` y `no-store`. Las cuentas se gestionan con `npm run admin:user`. Secciones: resumen (citas de hoy y solicitudes pendientes), agenda de citas, mensajes, Beauty Club (solo propietario) y cuenta. La navegación oculta lo que el rol no puede usar.

## Movimiento (E-018)

Animaciones de entrada en CSS (`motion-*`) y aparición al hacer scroll con `ScrollReveal` (clase `reveal`). Todo respeta `prefers-reduced-motion` y es mejora progresiva.

## Seguridad

Cabeceras en `next.config.ts`: CSP (orígenes externos: `www.openstreetmap.org` en `frame-src` y `challenges.cloudflare.com` para Turnstile), `X-Frame-Options`, `nosniff`, `Referrer-Policy`, `Permissions-Policy` y HSTS. Cada integración futura añade únicamente su origen a la CSP. Secretos solo en variables de entorno del servidor (`src/lib/server/env.ts`, validadas con Zod y exigidas en producción).
