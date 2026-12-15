# Fase 9 — Auditoría final

_Fecha: 2026-12-15. Decisiones: E-031 (`docs/decisiones.md`)._

## 1. Resumen

La web pasa todas las pruebas automáticas, no tiene vulnerabilidades conocidas en sus dependencias
y obtiene 100 en accesibilidad en todas las páginas medidas. La auditoría encontró y corrigió
problemas de rendimiento (JavaScript y fuentes de más, banner de cookies tardío), de SEO (sin
imagen para compartir) y dos fallos visuales en móvil. El objetivo de rendimiento (90 o más) no se
alcanza en este equipo; ver el apartado 4.

## 2. Pruebas

| Comprobación                                 | Resultado                              |
| -------------------------------------------- | -------------------------------------- |
| Unitarias (Vitest)                           | 240 de 240                             |
| Base de datos (PostgreSQL real)              | 42 de 42                               |
| E2E (móvil 360, tablet 820, escritorio 1440) | 196 superadas y 8 omitidas a propósito |
| Tipos, lint y formato                        | Sin errores                            |

Las omitidas son pruebas que no aplican a ese tamaño (API solo en escritorio, menú y botones
flotantes solo en móvil). La única prueba que falló tras los cambios lo hizo por el comportamiento
nuevo de los botones flotantes (apartado 6); se ajustó y se añadió una prueba de ese comportamiento.

## 3. Seguridad

- **Dependencias:** `npm audit` sin vulnerabilidades. Parches menores aplicados (Next.js 16.5.2,
  Playwright 1.66, Resend, Supabase, Prettier…). Quedan sin actualizar, a propósito, las versiones
  mayores con cambios incompatibles: TypeScript 7, ESLint 10 y Prisma 8 (en beta).
- **Cabeceras:** CSP, HSTS, `X-Frame-Options: DENY`, `nosniff`, `Referrer-Policy` y
  `Permissions-Policy` presentes en todas las respuestas; el panel añade `noindex` y `no-store`.
- **Panel:** las 37 acciones del servidor comprueban sesión y permiso con `requireAdmin` (o la
  sesión del cliente en «Mi cuenta»). Las únicas sin sesión son el inicio de sesión, que tiene su
  propio límite de intentos, y el cierre de sesión.
- **API:** todas las rutas públicas y de `/api/v1` delegan en módulos con límite de peticiones.
- **XSS e inyección:** el único HTML insertado son los datos estructurados (escapados con
  `serializeJsonLd`) y el script del banner de cookies (constante, sin datos de usuario). No se usan
  consultas SQL sin parámetros.

## 4. Rendimiento (Lighthouse 13, móvil)

Medido con `npx lighthouse` (D1, sin instalarlo) contra la compilación de producción en local.

**Antes de corregir** (portada): rendimiento 56, LCP 3,7 s, bloqueo 5,6 s.

**Después**, con la CPU calibrada para este equipo (`cpuSlowdownMultiplier=1.5`; el equipo puntúa
≈ 550 en el índice de Lighthouse, la mitad que un ordenador de referencia, y con el factor por
defecto de 4 los resultados salen el doble de pesimistas):

| Página                         | Rendimiento | LCP   | Accesibilidad | Buenas prácticas |
| ------------------------------ | ----------- | ----- | ------------- | ---------------- |
| Portada (primera visita)       | 67          | 1,0 s | 100           | 100              |
| Portada (cookies ya decididas) | 80          | 0,9 s | 100           | 100              |
| Servicios                      | 73          | 3,1 s | 100           | 100              |
| Galería                        | 75          | 1,3 s | 100           | 100              |
| Reservar                       | 80          | 0,8 s | 100           | 96               |
| Beauty Challenge               | 78          | 0,9 s | 100           | 100              |
| Contacto                       | 87          | 0,9 s | 100           | 96               |
| Beauty Club                    | 85          | 0,8 s | 100           | 100              |

Sin saltos de diseño (CLS 0) en ninguna página.

**Correcciones (E-031):** Zod fuera de las páginas sin formularios (−30 KB comprimidos por página),
fuentes solo con el subconjunto «latin» (de 6 a 3 archivos precargados), banner de cookies en el
HTML estático (la portada pasó de 4,4 s a 1,0 s de LCP), primeras fotos de Servicios y Galería sin
carga diferida.

**Lo que queda:** el tiempo de bloqueo restante es sobre todo trabajo del navegador (maquetación y
composición del texto con la fuente variable) y la hidratación de React, que en este equipo pesa
mucho más que en uno de referencia. **Pendiente para la Fase 10:** medir con PageSpeed Insights
sobre el despliegue real, que es la medida que cuenta; si sigue por debajo de 90, valorar reducir
los ejes de Fraunces (SOFT) o el JavaScript de la portada.

## 5. SEO

- Todas las páginas tienen un único `<h1>`, título y descripción propios, URL canónica (la
  portada la declara desde esta fase) y datos estructurados de Schema.org.
- **Imagen para compartir** en todas las páginas (`/images/branding/og-elvorea.jpg`, 1200 × 630,
  recorte de la foto del hero con el rótulo del salón). Los perfiles del Beauty Challenge tienen la
  suya.
- Lighthouse da 66 en SEO **solo** por `noindex`: la demo no se indexa a propósito (E-008). Al
  activar `ALLOW_INDEXING` en producción, ese punto desaparece. «Mi cuenta» y el panel nunca se
  indexan.
- La URL base sale de `NEXT_PUBLIC_SITE_URL`: hay que fijarla con el dominio en la Fase 10.

## 6. Accesibilidad, responsive y revisión visual

- **Accesibilidad:** 100 en Lighthouse en todas las páginas; las E2E pasan axe (WCAG 2.2 AA) en
  las páginas, el asistente, la reserva y el juego.
- **Responsive:** 15 páginas × 5 anchuras (320, 360, 820, 1024 y 1440 px) sin desbordamiento
  horizontal ni errores de consola.
- **Corregido — botones flotantes en móvil:** en pantallas de 390 × 844 (iPhone 12 a 15) el botón
  «Elvorea IA» tapaba «Reservar cita» y el «Reservar» flotante tapaba «Ver servicios». Ahora se
  ocultan mientras los botones del hero están en pantalla y vuelven al desplazarse. Comprobado en
  360 × 640, 360 × 740, 390 × 844 y 412 × 915.
- **Corregido — logotipo con «reducir movimiento»:** el reflejo quieto hacía desaparecer la «O».
  Ahora la versión quieta es un oro sin reflejo.

## 7. Pendiente (fuera del alcance de esta fase)

- Medir el rendimiento en el despliegue real (Fase 10).
- Datos legales reales del titular y dominio propio (Fase 10).
- Claves de producción de Upstash y Turnstile (opcional; hay alternativa en memoria).
- Pruebas E2E del panel con sesión real: el acceso exige el segundo factor del propietario; la
  lógica está cubierta por las pruebas de base de datos.
