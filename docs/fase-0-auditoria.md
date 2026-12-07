# ELVOREA — Informe de la Fase 0: auditoría y planificación

- **Fecha:** 2026-12-06
- **Estado:** pendiente de aprobación. No se ha escrito código de la aplicación.
- **Cambios realizados en esta fase:** reorganización de `CLAUDE.md`, copia del `.gitignore` de referencia, creación de `docs/` y de `PROJECT_STATUS.md`.

---

## 1. Diagnóstico técnico

### 1.1 Estado del directorio

| Elemento | Estado |
|---|---|
| Código fuente | No existe. Proyecto vacío. |
| `package.json` / dependencias | No existen. |
| Repositorio Git | No inicializado. |
| Archivos | `CLAUDE.md`, `.gitignore` (copiado en esta fase), `docs/`, `PROJECT_STATUS.md`. |
| Entorno local | Node 24.14.1, npm 11.4.2, Git 2.53. Compatible con Next.js 16. |
| Proyecto de referencia | `..\Lowbit Kode`: Next.js 16 + Prisma 7 + Supabase + Upstash + Resend + Sentry, en producción. Sus patrones están probados y se reutilizarán. |

**Conclusión:** partimos de cero. No hay conflictos con código existente ni deuda técnica heredada.

### 1.2 Revisión de coherencia de `CLAUDE.md`

Cambios aplicados (solo de orden, sin alterar requisitos):

1. Se añade el nombre **ELVOREA** (no aparecía en el documento) y un bloque **§0 Estado actual**.
2. Las reglas de comportamiento del antiguo §19 se integran en el §2 y se eliminan los duplicados («instalar librerías por comodidad» = regla 10, «cambiar de arquitectura» = regla 11, «funcionalidades ficticias» = regla 7).
3. El objetivo final, la nota sobre el aprendizaje y «trabaja como un equipo senior» pasan al §1, porque son permanentes y no solo de la Fase 0.
4. La nota del `.gitignore` pasa al §3 (herramientas), sin la errata «ultiliza».
5. El §20 se convierte en «§19 Instrucciones de la Fase 0».

**Contradicciones y huecos detectados** (requieren decisión; ver §8):

| # | Problema | Dónde | Propuesta |
|---|---|---|---|
| C1 | No se indica si ELVOREA es un **cliente real** o un **proyecto de demostración**. Sin esa respuesta, los precios, el equipo, la dirección y los testimonios serían inventados, algo que el propio documento prohíbe (§2.8, §14). | §1, §7 | Tratarlo como **demo de portfolio** (como FORNEA): datos de ejemplo centralizados, marcados como tales y con un aviso visible «Proyecto de demostración». Se sustituyen por datos reales si aparece un cliente. |
| C2 | La Home exige **testimonios**, pero el §14 prohíbe inventar reseñas. | §7.1 vs §14 | Si es una demo, testimonios marcados como ficticios. Si es un cliente real, la sección queda oculta hasta tener reseñas reales con su consentimiento. |
| C3 | El Beauty Club exige un **perfil de cliente**, pero en ningún sitio se define cómo se identifica el cliente (la reserva no requiere registro). | §8, §9 | Área «Mi cuenta» con acceso **sin contraseña** mediante un código por correo. El nivel se calcula en el servidor a partir de las citas completadas asociadas a su correo. |
| C4 | Ninguna fase incluye la **autenticación del panel** antes de la Fase 4, que ya necesita el panel de citas. | §18 | Mover la autenticación del panel a la Fase 3. |
| C5 | Ninguna fase incluye las **páginas legales** ni el **banner de cookies** (§13). | §18 | Esqueletos en la Fase 2; registro de consentimientos en la Fase 3. |
| C6 | La Fase 1 no incluye la **configuración inicial** (Git, Next.js, linters, pruebas, CI). | §18 | Añadirla al inicio de la Fase 1. |
| C7 | La Fase 2 incluye el **formulario de contacto**, pero el backend llega en la Fase 3. | §18 | En la Fase 2, formulario con validación en el cliente; el envío real se conecta en la Fase 3 (como en el proyecto de referencia). |
| C8 | No se mencionan **correos transaccionales** (solicitud recibida, cita confirmada o cancelada). Sin ellos, la reserva queda «en el aire» para el cliente. | §8 | Usar Resend (plan gratuito). También lo necesita el acceso por código de C3. |
| C9 | El §6 prohíbe «generar imágenes mediante código», pero también prohíbe los «espacios vacíos sin diseño» mientras no existan las imágenes definitivas. | §6 | Componente de imagen con **marcador de diseño** (superficie de marca con monograma, sin simular una fotografía) que se sustituye automáticamente cuando el archivo existe. No es una imagen falsa: es un estado vacío diseñado. |
| C10 | El Beauty Club incluye un **beneficio de cumpleaños**, pero la fecha de nacimiento no figura entre los datos del cliente. | §8 vs §9 | Campo opcional en «Mi cuenta», con finalidad explicada. Nunca obligatorio para reservar. |
| C11 | La «prioridad en determinadas reservas» del nivel PREMIUM no está definida y no puede implementarse sin reglas. | §9 | En la v1, los beneficios son **texto configurable** que el administrador aprueba. Cualquier regla automática (por ejemplo, abrir la agenda antes) se decide aparte. |
| C12 | «Historial de visitas» figura como entidad independiente. Si se guarda aparte de las citas, existen dos fuentes de verdad que pueden contradecirse. | §3 | La visita **es** una cita con estado `COMPLETED`. Una única fuente, imposible de manipular desde el navegador. |
| C13 | Un **mapa embebido** de Google instala cookies de terceros antes del consentimiento. | §7.5 vs §13 | Mapa con «carga al hacer clic» (fachada) y enlace a Google Maps. |
| C14 | `.gitignore` excluye `CLAUDE.md` de Git (decisión heredada de Lowbit Kode). | §3 | Correcto para no publicar instrucciones internas, pero el archivo **no tendrá copia en GitHub**. Conviene una copia de seguridad aparte. |

---

## 2. Arquitectura propuesta

**Una sola aplicación Next.js 16 (App Router), organizada por módulos de dominio**, igual que Lowbit Kode.

```
Navegador ──► Next.js (Vercel, región UE)
               ├─ Server Components (páginas públicas, casi sin JS)
               ├─ Client Components (reserva, juego, asesor, menú) cargados de forma diferida
               ├─ Route Handlers /api/* y Server Actions (validación con Zod)
               └─ src/modules/<dominio>/   ← lógica de negocio pura + servicios + repositorios
                        │
                        ├─► PostgreSQL (Supabase, Frankfurt) vía Prisma 7
                        ├─► Supabase Auth (identidad del panel y de los clientes)
                        ├─► Upstash Redis (rate limiting entre instancias serverless)
                        ├─► Resend (correos transaccionales)
                        ├─► Cloudflare Turnstile (anti-spam)
                        └─► Gemini API (Beauty Advisor, solo desde el servidor)
```

**Por qué así:**

- **Monolito modular frente a frontend y backend separados:** un solo despliegue, tipos compartidos de extremo a extremo y coste cero de infraestructura adicional. Los módulos aíslan dominios (reservas, club, asesor…) para que el sistema crezca sin convertirse en un bloque monolítico.
- **Lógica de negocio en funciones puras:** el cálculo de disponibilidad, los niveles del club y la puntuación del juego son funciones sin acceso a la base de datos. Se prueban con Vitest en milisegundos y no dependen de la interfaz.
- **Supabase Auth identifica y nuestra base de datos autoriza (D-035 de referencia):** los permisos viven en la tabla `admin_users`, nunca en el token. La autorización se comprueba en cada página y en cada Server Action.

### 2.1 Puntos críticos de diseño

**Reservas sin solapamientos (concurrencia).** La disponibilidad se calcula en el servidor, pero dos personas pueden pedir el mismo hueco a la vez. La garantía final la da PostgreSQL con una **restricción de exclusión**:

```sql
EXCLUDE USING gist (professional_id WITH =, tstzrange(starts_at, ends_at) WITH &&)
WHERE (status IN ('PENDING','CONFIRMED'))
```

La base de datos rechaza físicamente dos citas activas solapadas del mismo profesional; la segunda petición recibe un `409` y la interfaz ofrece otros huecos. Prisma no modela este tipo de restricción, así que va en una migración SQL manual. Además, cada envío lleva una **clave de idempotencia**, para que un doble clic no cree dos citas.

**Zonas horarias.** Todo se guarda en UTC (`timestamptz`) y se calcula en la zona del salón (`Europe/Madrid`, configurable), con `@date-fns/tz`, para gestionar correctamente los cambios de horario de verano.

**Beauty Club no manipulable.** El nivel nunca se guarda en el navegador ni se envía desde él. Se calcula en el servidor contando las citas `COMPLETED` dentro de una ventana móvil configurable (por ejemplo, los últimos 12 meses, que miden la continuidad). Solo el personal puede marcar una cita como completada.

**Beauty Advisor.** El modelo recibe un contexto generado a partir del catálogo real de la base de datos (servicios, precios, horarios, niveles del club). Las instrucciones del sistema le prohíben inventar datos y diagnosticar. Cuando falla la cuota o la red, responde un **motor de respuestas predefinidas** basado en reglas sobre el mismo catálogo. No se guardan conversaciones (privacidad).

**Animaciones.** CSS (animaciones guiadas por scroll e `IntersectionObserver`) para las apariciones y los efectos hover, y **Motion** (`LazyMotion`, unos 5 KB) solo en los componentes interactivos: pasos de la reserva, juego, asesor y menú móvil. Motivo: es el mismo criterio de rendimiento que D-020 de referencia, sin renunciar a Motion donde aporta valor. `prefers-reduced-motion` se respeta globalmente.

---

## 3. Estructura de directorios

```
elvorea/
├─ .github/workflows/ci.yml        # lint + typecheck + test + build
├─ docker-compose.yml               # PostgreSQL local (dev y pruebas)
├─ prisma/
│  ├─ schema.prisma
│  ├─ migrations/
│  └─ seed.ts                       # datos de demostración, marcados como tales
├─ public/images/{hero,salon,hair,beauty,nails,team,services,gallery,branding}/
├─ scripts/                         # comprobación de imágenes, alta de admin, migraciones
├─ src/
│  ├─ app/
│  │  ├─ (site)/                    # web pública (URLs en español)
│  │  │  ├─ page.tsx                # Home
│  │  │  ├─ servicios/[categoria]/
│  │  │  ├─ equipo/  galeria/  contacto/
│  │  │  ├─ reservar/
│  │  │  ├─ beauty-club/  beauty-challenge/
│  │  │  └─ legal/{privacidad,cookies,aviso-legal}/
│  │  ├─ mi-cuenta/                 # área del cliente (Beauty Club)
│  │  ├─ admin/                     # panel protegido
│  │  ├─ api/                       # availability, appointments, contact, advisor
│  │  ├─ sitemap.ts  robots.ts  layout.tsx
│  ├─ components/
│  │  ├─ ui/                        # shadcn/ui
│  │  ├─ layout/                    # cabecera, menú, pie, botón de reserva fijo
│  │  ├─ media/                     # SalonImage + marcador de diseño
│  │  └─ motion/                    # primitivas de animación reutilizables
│  ├─ modules/                      # un directorio por dominio
│  │  ├─ catalog/   team/   booking/   customers/
│  │  ├─ club/      challenge/  advisor/   contact/  admin/  settings/
│  │  │   └─ cada uno: schemas.ts · service.ts · repository.ts · *.test.ts · components/
│  ├─ content/                      # contenido estático: preguntas del juego, galería, FAQ, registro de imágenes
│  ├─ lib/                          # utilidades, env.ts, fuentes, datos estructurados
│  │  └─ server/                    # db, rate-limit, errores, email, turnstile (server-only)
│  ├─ hooks/
│  └─ types/
├─ tests/{e2e,integration}/
└─ docs/  README.md  ARCHITECTURE.md  IMAGE_ASSETS.md  PROJECT_STATUS.md  .env.example
```

**Por qué módulos por dominio y no carpetas por tipo** (`/services`, `/schemas`, `/types` globales): todo lo de «reservas» vive junto, así que para entender o cambiar una funcionalidad se abre una sola carpeta. La separación que pide el §17 se mantiene dentro de cada módulo (esquemas, servicio, repositorio y pruebas en archivos distintos).

**URLs públicas en español** (`/servicios`, `/reservar`) para el SEO local. El código (identificadores, módulos) va en inglés, por convención profesional. Sin internacionalización en la v1, salvo que la pidas.

---

## 4. Modelo de datos inicial

```
SalonSettings (fila única)   nombre, datos legales (null = pendiente), dirección, teléfono,
                             whatsapp, email, timezone, antelación mínima, ventana de reserva,
                             intervalo entre huecos, textos de la política de cancelación
BusinessHours                weekday, opensAt, closesAt (minutos; admite jornada partida)
ClosureDay                   date, motivo                       ← festivos y cierres

ServiceCategory 1─N Service  Service: slug, nombre, descripción, durationMin, bufferMin,
                             priceCents, priceFrom(bool), imageKey, active, order
Professional  N─M Service    (ProfessionalService)
Professional  1─N ProfessionalSchedule (weekday, start, end)
Professional  1─N TimeOff    (startsAt, endsAt, motivo)

Customer                     firstName, lastName, email (único, normalizado), phone,
                             birthDate?, authUserId?, anonymizedAt?
Appointment                  customer, professional, service, startsAt, endsAt (UTC),
                             status [PENDING|CONFIRMED|CANCELLED|COMPLETED|NO_SHOW],
                             instantánea de nombre, precio y duración del servicio, notes,
                             source [WEB|ADMIN], idempotencyKey (único)
                             + EXCLUDE gist anti-solapamiento
AppointmentStatusChange      appointment, from, to, adminUser?, at, note   ← trazabilidad

MembershipTier               code [ESSENTIAL|PREMIUM|VIP], nombre, minVisits, order
MembershipProgram (única)    windowMonths, reglas de revisión, active
Benefit                      tier, título, descripción, status [DRAFT|APPROVED], order
                             ← solo los APPROVED se muestran (nada inventado en público)

AdminUser                    authUserId, email, role [OWNER|STAFF], active, professional?
ContactMessage               nombre, email, teléfono, mensaje, status, createdAt
ConsentRecord                tipo, versión del texto, concedido, fecha, referencia
```

**Decisiones del modelo:**

- **Instantánea del precio en la cita:** si el precio del servicio cambia mañana, el historial no se reescribe.
- **El historial de visitas es una consulta, no una tabla** (ver C12).
- **El nivel del club se calcula, no se guarda.** Así no hay estados desincronizados. Si el rendimiento lo exigiera, se añadiría una caché recalculable.
- **`AppointmentStatusChange`:** auditoría de quién confirmó o canceló cada cita y cuándo.
- **RGPD:** el borrado de un cliente se hace por **anonimización** (se conservan las citas para las estadísticas, sin datos personales).

---

## 5. Base de datos y servicios externos

| Servicio | Uso | Plan | Necesario desde |
|---|---|---|---|
| **Supabase** (PostgreSQL + Auth) | Datos, autenticación del panel y de los clientes | Free (500 MB; **se pausa tras 7 días sin actividad**) | Fase 3 |
| **Docker** (PostgreSQL 17 local) | Desarrollo y pruebas; las pruebas nunca tocan Supabase | Gratis | Fase 3 |
| **Vercel** | Hosting | Hobby (**solo uso no comercial**) | Fase 10 |
| **Upstash Redis** | Rate limiting (reservas, contacto, asesor, login) | Free | Fase 3 |
| **Resend** | Correos de reserva y códigos de acceso | Free (requiere **dominio verificado**) | Fase 3–4 |
| **Cloudflare Turnstile** | Anti-spam en formularios | Gratis | Fase 3 |
| **Gemini API** (Google AI Studio) | Beauty Advisor | Nivel gratuito, sin facturación | Fase 7 |
| **Sentry** | Errores en producción | Developer (gratis) | Fase 10 (opcional) |
| **GitHub** | Repositorio y CI | Gratis | Fase 1 |

Los límites concretos de cada plan **se verificarán en su documentación oficial antes de configurarlos** (§3). Las cifras de esta tabla son orientativas.

**Funcionalidades que dependen de integraciones externas:** reservas (BD + correo), Beauty Club (BD + Auth + correo), Beauty Advisor (Gemini), contacto (BD + correo + Turnstile), panel (Auth), rate limiting (Upstash). **No dependen de nada externo:** las páginas comerciales, la galería y el Beauty Challenge.

---

## 6. Riesgos técnicos y económicos

| Riesgo | Impacto | Mitigación |
|---|---|---|
| **Vercel Hobby prohíbe el uso comercial.** | Si ELVOREA pasa a ser un cliente real, hay que pagar Vercel Pro (unos 20 $/mes) o desplegar en la cuenta del cliente. | Para la demo de portfolio sirve Hobby. Documentarlo en la propuesta comercial. |
| **Supabase Free se pausa por inactividad.** | Un posible cliente abre la demo y las reservas fallan. | Estado de error elegante + documentar la reactivación; Supabase Pro si es un cliente real. |
| **Nivel gratuito de Gemini:** Google puede usar los datos para mejorar sus productos, y los límites y modelos gratuitos cambian a menudo. | RGPD y disponibilidad. | No enviar datos personales (filtro previo), informarlo en la política de privacidad, fallback por reglas siempre activo, nombre del modelo en una variable de entorno. Verificar las condiciones vigentes al empezar la Fase 7. |
| **Resend sin dominio** solo entrega correos a la dirección de la cuenta. | Sin un dominio no hay correos a clientes reales. | Comprar un dominio barato o usar un subdominio de Lowbit Kode para la demo. **Decisión pendiente.** |
| **Supabase Auth con SMTP por defecto** solo envía a los miembros del equipo y con un límite muy bajo. | El acceso de clientes por código no funcionaría. | Configurar Resend como SMTP personalizado de Supabase. |
| **Next.js 16** introduce cambios incompatibles (`proxy.ts`, etc.). | Errores por usar APIs antiguas. | Consultar `node_modules/next/dist/docs/` antes de cada API (igual que en Lowbit Kode). |
| **Concurrencia en las reservas.** | Citas duplicadas. | Restricción de exclusión + idempotencia + pruebas de integración concurrentes. |
| **Imágenes aún no disponibles.** | Una web «vacía» mientras se generan. | Marcadores de diseño + `IMAGE_ASSETS.md` con prompts coherentes desde la Fase 1. |
| **Alcance grande** (10 fases, 4 subsistemas complejos). | Fases que se alargan o quedan a medias. | Entregables verificables por fase y pruebas en cada una. |

---

## 7. Plan de fases (propuesta ajustada)

Se mantiene la numeración del `CLAUDE.md`. Los cambios propuestos van en **negrita**.

| Fase | Contenido | Entregable verificable |
|---|---|---|
| **0** | Auditoría y plan | Este informe aprobado |
| **1** | **Fundaciones:** Git, Next.js 16, TypeScript estricto, Tailwind 4, shadcn/ui, ESLint + Prettier, Vitest + Playwright, CI, validación del entorno con Zod. **Diseño:** tokens, tipografías, navegación, componentes base, `SalonImage` + marcadores, `IMAGE_ASSETS.md`, Home completa y responsive. | `build`, `lint`, `typecheck` y `test` en verde; Home navegable en 5 tamaños de pantalla; axe sin errores |
| **2** | Servicios, equipo, galería (filtros + lightbox), contacto (validación en el cliente), ubicación, SEO inicial (metadatos, sitemap, robots, `HairSalon` JSON-LD). **Esqueletos de las páginas legales + banner de cookies.** Contenido en `src/content/*.ts`, validado con Zod y servido mediante repositorios. | Páginas completas, pruebas de componentes y E2E de navegación |
| **3** | PostgreSQL (Docker + Supabase), Prisma, modelo, migraciones, **seed desde los mismos archivos de contenido** (sin duplicar), repositorios conectados a la BD, errores centralizados, rate limiting, Turnstile, **autenticación del panel (Supabase Auth + MFA)**, **contacto real + Resend**, registro de consentimientos. | Pruebas de integración con BD local; login del panel |
| **4** | Reservas: motor de disponibilidad, flujo de 7 pasos (con la opción «sin preferencia de profesional»), concurrencia, estados, **correos**, panel de citas. | Pruebas unitarias de disponibilidad, de integración de concurrencia y E2E de reserva completa |
| **5** | Beauty Club: niveles, ventana de continuidad, beneficios aprobados, **área «Mi cuenta» con acceso por código**, administración del programa. | Pruebas del cálculo de niveles y E2E del área de cliente |
| **6** | Beauty Challenge: preguntas visuales, reglas de puntuación transparentes, resultados, recomendaciones, compartir (Web Share API + enlace). | Pruebas de las reglas y E2E del juego |
| **7** | Beauty Advisor: verificación de Gemini, endpoint, contexto del catálogo, límites, fallback por reglas, widget. | Pruebas con modelo simulado y E2E del fallback |
| **8** | Panel completo: dashboard con datos reales, clientes, servicios, profesionales, horarios, configuración. | Pruebas de autorización y E2E del panel |
| **9** | Auditoría final: seguridad (CSP, cabeceras), Lighthouse, accesibilidad, responsive, documentación. | Informe de calidad |
| **10** | Producción: Supabase y Vercel (UE), dominio, variables, Sentry. **Solo con tu autorización.** | Guía de despliegue + web publicada |

Las pruebas se escriben **en cada fase**. La Fase 9 las revisa, no las crea.

---

## 8. Dependencias necesarias

Se instalan **en la fase en que se usan**, no todas al principio.

| Paquete | Para qué | Fase |
|---|---|---|
| `next`, `react`, `react-dom`, `typescript` | Base | 1 |
| `tailwindcss`, `@tailwindcss/postcss`, `tw-animate-css` | Estilos | 1 |
| `shadcn` (CLI), `@base-ui/react`, `class-variance-authority`, `clsx`, `tailwind-merge` | Componentes accesibles (mismo estilo que Lowbit Kode) | 1 |
| `lucide-react` | Iconos | 1 |
| `motion` | Animaciones interactivas (carga diferida) | 1 |
| `zod` | Validación en el cliente, el servidor y el entorno | 1 |
| `server-only` | Impide importar código del servidor desde el cliente | 1 |
| `eslint`, `eslint-config-next`, `eslint-config-prettier`, `prettier`, `prettier-plugin-tailwindcss` | Calidad de código | 1 |
| `vitest`, `@vitejs/plugin-react`, `jsdom`, `@testing-library/*` | Pruebas unitarias y de componentes | 1 |
| `@playwright/test`, `@axe-core/playwright` | E2E y accesibilidad | 1 |
| `react-hook-form`, `@hookform/resolvers` | Formularios | 2 |
| `prisma`, `@prisma/client`, `@prisma/adapter-pg`, `pg` | Base de datos | 3 |
| `@supabase/ssr`, `@supabase/supabase-js` | Autenticación | 3 |
| `@upstash/ratelimit`, `@upstash/redis` | Rate limiting | 3 |
| `resend` | Correo | 3 |
| `date-fns`, `@date-fns/tz` | Fechas y zona horaria en la disponibilidad | 4 |
| `@google/genai` | SDK oficial de Gemini | 7 |
| `@sentry/nextjs` | Monitorización (opcional) | 10 |

**Descartados por ahora:** `next-intl` (solo español), `inngest` (no hay tareas largas en segundo plano), librerías de calendario pesadas (el selector de fecha será un componente propio accesible) y `framer-motion` (su sucesor es `motion`).

---

## 9. Complejidad estimada por funcionalidad

| Funcionalidad | Complejidad | Motivo |
|---|---|---|
| Fundaciones + sistema de diseño | M | Configuración conocida (referencia) |
| Home con animaciones y hero | L | Exigencia visual alta, responsive y rendimiento |
| Servicios, equipo, contacto | M | Contenido + SEO |
| Galería con filtros y lightbox | M | Accesibilidad del lightbox (foco, teclado) |
| Legal + cookies | M | Textos propios con datos pendientes marcados |
| Backend base + autenticación del panel | L | Seguridad, MFA, migraciones |
| **Motor de disponibilidad** | **XL** | Horarios, descansos, festivos, duración, zona horaria, concurrencia |
| Flujo de reserva (UI) | L | 7 pasos, estados, errores, accesibilidad |
| Beauty Club + área de cliente | L | Autenticación de clientes + reglas configurables |
| Beauty Challenge | M | Lógica sencilla, mucho trabajo visual |
| Beauty Advisor | L | Contexto, límites, fallback, privacidad |
| Panel completo + dashboard | L | Muchas pantallas CRUD |
| Auditoría + producción | M | Revisión y despliegue |

S = horas · M = 1–2 sesiones · L = 3–5 sesiones · XL = más de 5 sesiones.

---

## 10. Decisiones que necesito antes de la Fase 1

1. **¿ELVOREA es una demo de portfolio o un cliente real?** (C1, C2). Afecta a todos los datos, los testimonios y los costes.
2. **Dominio para los correos** (Resend): ¿uno propio para ELVOREA, un subdominio de lowbitkode.com o lo dejamos para la Fase 10 (los correos solo llegarían a tu cuenta mientras tanto)?
3. **Área de cliente con acceso por código de correo** para el Beauty Club (C3). ¿De acuerdo?
4. **Ajustes al plan de fases** del apartado 7. ¿Los apruebas para actualizar `CLAUDE.md`?
5. **¿Solo español** o necesitamos inglés u otro idioma desde el inicio?
