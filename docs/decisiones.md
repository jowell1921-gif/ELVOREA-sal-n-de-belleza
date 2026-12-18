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

### E-020 · Retirada de la sección «Equipo» y galería solo con imágenes entregadas (2026-12-07)

- **Decisión del propietario:** se eliminan la sección de la Home y la página `/equipo` (con su enlace en el
  menú y el sitemap). Los profesionales **siguen existiendo** en los datos y en la reserva (paso «Elige
  profesional»); en la carta de servicios, su nombre lleva a la reserva con servicio y profesional ya elegidos.
- La web solo muestra imágenes en la galería; el resto de huecos, el marcador de diseño. La galería pasa a 9
  piezas y sus filtros solo muestran categorías con imágenes.
- Las fotografías de banco de uso libre se aceptan como excepción a §6 del encargo, con su procedencia anotada
  en `IMAGE_ASSETS.md`.
- **Ojo con las cachés:** si una imagen cambia de contenido, cambia también su nombre de archivo; el optimizador
  de Next y la CDN guardan la versión anterior por URL.

### E-021 · API `/api/v1` compartida con la app móvil (Fase 5B, 2026-12-07)

- **Qué:** la futura app Flutter (tema oscuro, solo clientes) usa el mismo backend que la web, mediante
  una API REST versionada en `src/app/api/v1/`. Sigue el patrón probado en FORNEA: formato único de error
  `{ error: { code, message, details?, requestId } }` con cabecera `X-Request-Id`, `operationId` estables,
  contrato `docs/api/openapi.json` **generado desde Zod** (`npm run docs:api`) y guía en `docs/flutter/`.
- **Por qué:** una sola fuente de reglas. Los manejadores de la API solo traducen HTTP; reutilizan los
  servicios de la web. La lógica de «Mi cuenta» pasa a `modules/account/account-service.ts`, que usan a la
  vez las Server Actions y la API.
- **D1 · Sin captcha en la app:** Turnstile no existe en apps nativas. Los servicios de acceso y contacto
  aceptan `captcha: null` (canal `app`), con límites propios y más estrictos, además de la espera de 60 s
  entre códigos. La web sigue exigiendo Turnstile. La atestación de la app (Play Integrity / App Attest)
  queda para la Fase 10.
- **D2 · Solo clientes:** el panel del salón sigue siendo solo web.
- **D3 · Prueba de consumidor:** `tests/e2e/api-v1.spec.ts` recorre todas las operaciones con un cliente
  que solo conoce el contrato publicado y valida peticiones y respuestas con ajv (dependencias de
  desarrollo `ajv` y `ajv-formats`). Además, una prueba unitaria falla si `openapi.json` o
  `docs/flutter/errores.md` no coinciden con el código.
- **D4 · Versionado:** en v1 solo se añaden campos, operaciones y valores; un cambio incompatible exige
  `/api/v2`. Las fases 6 y 7 añaden sus operaciones a v1.
- **Autenticación:** token Bearer (la misma sesión de 30 días que la web; en la base de datos solo su
  SHA-256). Sin cookies, así que no hay CSRF que proteger.

### E-022 · Fotos repartidas por todos los huecos de la web (2026-12-14)

- **Decisión del propietario:** las fotografías ocupan todos los huecos de imagen (hero, «Un salón sin
  secciones», «De la carta», Beauty Club, Beauty Advisor y las 9 portadas de servicio); no queda ningún
  marcador de diseño. El mosaico de la Home sigue con sus 5 fotos y `/galeria` con las 9. Sustituye a la
  parte de E-020 que dejaba las imágenes solo en la galería.
- **Una sola carpeta:** todas las fotos viven en `public/images/gallery/`. Cada hueco de
  `src/content/images.ts` apunta a uno de esos archivos, así una foto que se ve en dos sitios no se
  duplica en disco. El hueco conserva su proporción de diseño; `focus` decide el recorte.
- Se añaden 5 fotos de Pexels (licencia de uso libre, también comercial), con autor anotado en
  `IMAGE_ASSETS.md`.
- Peluquería masculina y Barbería comparten foto: el propietario no considera necesaria otra.
- La primera imagen de la Home pasa a ser `clienta-gafas-salon` (antes `corte2.webp`, fuera de Git por los
  logotipos de Nike), por decisión expresa del propietario; el bob rubio pasa a «Peluquería femenina».
  Origen de las fotos de banco: Pexels.

### E-023 · Fotos en alta definición (2026-12-14)

- **Problema:** las fotos se veían algo blandas por dos motivos. (1) Se guardaban a 2000 px con calidad 82 y
  Next las volvía a comprimir. (2) Al recortar una foto apaisada para cubrir un hueco vertical, se pinta más
  ancha que el hueco, pero el navegador pedía la versión del ancho del hueco (hasta 1,9 veces menor).
- **Solución:** los maestros se exportan desde los originales a **3200 px de lado mayor y calidad 92**
  (quien visita nunca los descarga tal cual: next/image sirve AVIF/WebP del tamaño justo, calidad 90). El
  manifiesto de imágenes guarda además las **dimensiones reales** de cada archivo (leídas de la cabecera,
  sin dependencias) y `ImageView` multiplica el `sizes` por lo que la foto se amplía al recortarse
  (`coverScale`, máximo ×3).
- **Límite:** las 5 fotos generadas con IA solo existen a 1456×1088. Se ven bien en los huecos, pero para
  verlas nítidas a pantalla completa (vista ampliada de la galería en pantallas grandes) hay que
  regenerarlas o ampliarlas en origen a 2400 px o más.
- Tras cambiar el contenido de un archivo sin cambiar su nombre, hay que vaciar `.next/cache/images` en
  local; en producción el despliegue empieza con la caché vacía.

### E-024 · Beauty Challenge (Fase 6, 2026-12-14)

- **Qué:** juego de 6 preguntas visuales en `/beauty-challenge`, sin registro, con resultado, servicios
  recomendados de la carta (cada uno con su enlace de reserva) y página pública por perfil
  (`/beauty-challenge/[perfil]`) para compartir. Decisiones D1 a D5 aprobadas por el propietario.
- **Reglas transparentes:** cada respuesta suma 1 a 3 puntos a uno o dos de los 5 perfiles; gana el que más
  suma y los empates los decide un orden fijo. La página y la API publican las reglas y los puntos; el
  resultado explica qué respuestas lo decidieron y avisa de que no es un diagnóstico.
- **Un solo motor:** `scoreChallenge` (`src/modules/challenge/challenge-engine.ts`) es puro y lo usan el
  juego en el navegador, la API (`POST /api/v1/challenge/result`) y las pruebas. Una prueba recorre las
  2.304 combinaciones posibles: todas dan resultado y los 5 perfiles son alcanzables.
- **Privacidad:** en la web las respuestas no salen del navegador; en la API se calculan y no se guardan.
  Compartir envía solo la página del perfil, nunca las respuestas.
- **Imágenes (D1):** cada respuesta y cada perfil tienen su hueco `challenge.*` en el registro, que de
  momento reutiliza fotos ya entregadas. Las preguntas de colores y manicura usan muestras de color (diseño,
  no imágenes generadas).
- **Animación (D4):** CSS propio, sin dependencias: cada pantalla entra de lado y pasa de borrosa a nítida
  (al volver atrás, desde el otro lado). Con «reducir movimiento» no hay animación. El foco va al titular de
  cada pantalla.
- **Contenido:** preguntas, perfiles y servicios recomendados en `src/content/challenge.ts`, validados con
  Zod (un servicio que no exista en la carta rompe la compilación).

### E-025 · Orden de fotos de la Home, monograma y nueva tipografía de titulares (2026-12-14)

A petición del propietario:

- **Fotos de la Home:** arriba van `gallery-melena-ondas` (hero), `corte-rizos` («Un salón sin
  secciones») y `gallery-06` («De la carta»). Las que estaban ahí bajan a los huecos que dejan: el salón
  rosa al Beauty Club, `gallery-08` al Beauty Advisor y `clienta-gafas-salon` al mosaico y la galería
  (hueco `gallery.03`).
- **Monograma «E»:** el anillo flotante del hero lleva dentro una «E» cursiva en bronce, sobre un disco
  crema translúcido con un segundo aro fino, como un sello. Flota (deriva vertical) y «respira» (escala
  0,94 a 1,06 en 6 s, con la propiedad `scale` para no pisar la deriva). Ahora se ve también en móvil.
  Decorativo (`aria-hidden`); con «reducir movimiento» queda quieto. Rediseñado en E-026.
- **Titulares en Fraunces** en lugar de Bodoni Moda. Motivo: la didona tiene trazos finísimos que, a
  tamaño grande y sobre el crema, se perdían y costaba leer el titular. Fraunces es también una serif
  editorial con tamaño óptico, pero de contraste moderado; se usa a peso 500 y con el eje «SOFT» a 50
  (curvas algo más redondas, más cálidas). Sigue autoalojada con `next/font` (sin peticiones a Google).

### E-026 · Logotipo en oro, sello giratorio, «Inicio» y fusión de Barbería (2026-12-14)

A petición del propietario:

- **Logotipo ELVOREA en oro pulido**, como el rótulo dorado de las fotos del salón: degradado metálico
  recortado al texto (`.wordmark-gold`) con un reflejo claro que recorre las letras cada 7 s. Sigue siendo
  texto real (nítido y legible por lectores de pantalla). Como logotipo, queda fuera del requisito de
  contraste de WCAG; en modo de alto contraste vuelve al color del sistema. Con «reducir movimiento», el
  reflejo no se mueve.
- **Sello del hero:** sustituye al monograma de E-025. Un anillo con «ELVOREA · SALÓN UNISEX · MADRID»
  que gira despacio (36 s por vuelta) alrededor de una «E» cursiva en el mismo oro, con su reflejo. El sello
  entero flota y respira. Decorativo (`aria-hidden`).
- **Reflejo en bucle continuo:** el degradado es periódico y mide el doble del texto; la animación (5 s,
  lineal) lo desplaza exactamente un periodo, así el brillo pasa sin pausas ni saltos.
- **Óvalo dorado en la cabecera:** al pasar el ratón o con el foco del teclado, cada enlace (Inicio,
  Servicios, Galería, Beauty Club, Contacto, Mi cuenta y Reservar cita) muestra detrás una píldora en el
  oro del logotipo (`.gold-pill`), en tonos claros para que el texto negro supere 8:1 de contraste.
- **«Inicio» en la navegación principal** (cabecera, menú móvil y pie), como ruta `home`. El sitemap no la
  repite: la portada ya va primero.
- **Fuera la categoría «Barbería»:** era redundante con Peluquería masculina. Sus servicios (arreglo de barba
  y afeitado clásico) pasan a Peluquería masculina, que ahora los menciona en su descripción; nada se
  pierde, y las citas y los enlaces `/reservar?servicio=…` siguen valiendo. `/servicios/barberia` da 404.
  El seed borra las categorías retiradas del contenido que se han quedado sin servicios (`onDelete:
Restrict` protege las que aún tengan).

### E-027 · Hero «fila de espejos», nuevo titular y óvalo dorado en todos los botones (2026-12-14)

A petición del propietario (diseño provisional, no definitivo):

- **Titular:** «Entra como eres. Sal como quieras.» (sustituye a «Cortamos, coloreamos y cuidamos»).
- **Propuesta C, «fila de espejos»:** se abandona el esquema texto a la izquierda / imagen a la derecha,
  común a FORNEA y Lowbit Kode. Arriba, tres espejos en arco sobre una
  línea fina (el tocador), como la fila de espejos dorados de las fotos del salón: el central, más alto
  (`hero.main`), y dos laterales más estrechos (`hero.left` y `hero.right`, huecos nuevos que reutilizan
  `gallery-07` y `gallery-09` para no repetir las fotos de las secciones de abajo). Se descubren en
  secuencia (central y después laterales); debajo, el titular, el texto y los botones, centrados. Primero se
  probó con el texto arriba; el propietario pidió invertirlo. El sello de E-026 se mantiene, entre el espejo izquierdo y el
  central; en móvil, más pequeño y desplazado para no tapar la foto.
- **Óvalo dorado en todos los botones:** `buttonVariants` incluye `.gold-pill` (todas las variantes), y
  también los filtros y flechas de la galería, el banner de cookies y los botones del menú móvil. El
  texto pasa a negro sobre el oro claro (más de 8:1). Los botones de texto («Volver al paso anterior», «Reintentar», «Ver la carta completa», «Abrir la galería», «Atrás»…) también lo muestran, con `.text-pill` (relleno compensado con margen negativo para que el texto no se mueva). Los enlaces dentro de un párrafo (política de privacidad, etc.) siguen subrayados. Excepción: «Eliminar mi cuenta» mantiene el rojo,
  para no presentar una acción destructiva como una invitación.

### E-028 · Nitidez de los espejos del hero (2026-12-14)

Las tres fotos del hero se veían blandas. Dos causas: el registro declaraba la proporción 4:5, pero los
espejos se pintan a 5:7 (central) y 5:8 (laterales), así que el cálculo de ampliación al recortar (E-023)
se quedaba corto; y, aun corregido, una foto servida a su tamaño justo se ve blanda en pantallas
normales. Solución: los huecos `hero.*` declaran la proporción real con la que se pintan, y sus `sizes`
piden el doble del ancho (como en una pantalla Retina). Medido a 1920 × 1080: los laterales reciben
2–2,5 veces la resolución que ocupan y el central, el original completo (1456 px, el máximo que existe de
esa foto generada con IA). Coste: unos cientos de KB más, solo en la portada.

### E-029 · Beauty Advisor con Gemini (Fase 7, 2026-12-14)

El propietario pidió completar la fase sin detenerse, así que las decisiones se tomaron con los
criterios del prompt maestro (§11) y quedan aquí para revisarlas:

- **Proveedor y modelo:** Gemini API de Google AI Studio, **solo nivel gratuito** y sin facturación.
  Modelo por defecto `gemini-3.5-flash-lite` (estable, recomendado por Google para proyectos nuevos y
  con nivel gratuito), configurable con `GEMINI_MODEL`. Comprobado en la documentación oficial
  (ai.google.dev/gemini-api/docs/rate-limits, aistudio.google.com/docs/models y /pricing) el
  2026-12-14. Los límites exactos del nivel gratuito solo se ven en la página de límites de AI Studio,
  por eso el código no depende de una cifra: limita por su cuenta y cae al modo básico ante un 429.
- **Sin SDK:** una sola llamada REST (`generateContent`) con `fetch`; no justifica una dependencia.
  No se envían `temperature` ni `top_p` (los modelos 3.6+ y 4 los ignoran y avisan de errores
  futuros). Clave en la cabecera `x-goog-api-key`, solo en el servidor.
- **Contexto del negocio generado, no escrito a mano:** `advisor-knowledge.ts` construye el contexto
  desde la carta, el horario y el Beauty Club (solo beneficios aprobados), las mismas fuentes que la
  web. Las instrucciones prohíben inventar precios, promociones, horarios o disponibilidad, obligan a
  reconocer lo que no sabe y avisan de que el salón es una demostración.
- **Salvaguardas antes de salir del servidor:** se ocultan correos, teléfonos y DNI/NIE, y las
  preguntas de salud (caída, dermatitis, alergias, embarazo…) reciben una respuesta fija sin llegar a
  Gemini: no diagnostica ni prescribe.
- **Límites:** 20 preguntas / 10 min por IP en la web y 15 en la app (huella cifrada, mismo limitador
  que el resto); presupuesto global diario de llamadas a Gemini (`GEMINI_DAILY_LIMIT`, 200 por
  defecto); tras un 429 se deja de llamar 60 s.
- **Modo básico (fallback):** reglas fijas con datos reales (precio y duración por servicio y
  sinónimos, horario, ubicación, club, reservas, contacto). Se usa sin clave, sin cuota, con Gemini
  caído o con la respuesta bloqueada. El asistente nunca devuelve un error por culpa de Gemini.
- **Sin guardar conversaciones:** el historial vive en la memoria del navegador (máx. 12 mensajes) y
  se envía en cada petición. Nada en base de datos. La política de privacidad (versión 2026-12-14.1)
  explica el envío a Google y que su nivel gratuito puede usar el contenido para mejorar sus productos.
- **Enlaces seguros:** los enlaces de reserva de cada respuesta los calcula el servidor a partir de la
  carta (servicios nombrados en el texto), nunca del texto del modelo. El texto se muestra como texto
  plano (sin HTML ni markdown), así que no hay riesgo de XSS.
- **Widget:** botón flotante abajo a la izquierda (la reserva flotante del móvil va a la derecha),
  diálogo no modal accesible (registro que se anuncia, Escape, foco de vuelta), estado de conexión (IA,
  modo básico o sin conexión), indicador de escritura, sugerencias, error comprensible con
  «Reintentar» y aviso de privacidad permanente. Animaciones solo sin «reducir movimiento». Las
  preguntas de ejemplo de la Home abren el asistente y la envían.
- **API de la app:** `getAdvisor` (saludo, sugerencias, aviso y si hay IA) y `askAdvisor`
  (`POST /api/v1/advisor/messages`), con el mismo servicio y contador propio.
- **Botón «Elvorea IA»:** sello con el monograma «EI» en oro, con el mismo lenguaje que el sello del
  hero (disco crema, aro fino interior), y la etiqueta «Elvorea IA» debajo; halo dorado discreto
  mientras está cerrado. Petición del propietario.
- **Prueba con Gemini real (2026-12-14):** con la clave gratuita del propietario, `npm run
advisor:smoke -- "pregunta"` respondió en 1–7 s con precios y duraciones correctos; ante un
  descuento inventado, un hueco concreto y un intento de saltarse las instrucciones respondió que no lo
  sabe o redirigió sin revelar nada. Se reforzó la regla de decir «desde» cuando el precio lo lleva.
- **Pruebas:** el servidor E2E arranca sin clave; nunca se llama a Gemini en pruebas. El cliente de
  Gemini se prueba con `fetch` simulado (cabeceras, cuerpo y clasificación de errores).

### E-030 · Panel administrativo completo y web pública desde la base de datos (Fase 8, 2026-12-14)

- **D1 · La web pública lee de la base de datos** (lo previsto en E-011). `src/modules/site/`
  construye una instantánea (`SiteData`: salón, carta, equipo y datos legales) con
  `getSiteData()`, memorizada por petición. Las páginas siguen siendo estáticas: se regeneran al
  guardar en el panel (`revalidatePath("/", "layout")`) y, como red de seguridad, cada hora
  (`revalidate = 3600` en el layout de la web). Si la base de datos falla o está vacía, se publica el
  contenido de `src/content/` y la web nunca se queda en blanco. Se publica un servicio solo si está
  activo, su categoría también y tiene algún profesional activo; una categoría, solo si tiene servicios
  publicados. Nombre, descripción, rango de precios y zona horaria del salón son de marca y siguen en
  `src/content/salon.ts`.
- **D2 · Desactivar en lugar de borrar.** Un servicio o profesional con citas (o un profesional con
  usuario del panel) no se borra: se desactiva, para no perder el historial. Lo que nunca se ha usado sí
  se puede borrar. Una categoría solo se borra vacía.
- **D3 · Los cambios de la carta no tocan las citas.** Cada cita guarda nombre, precio y duración del
  momento de la reserva; el detalle de la cita lo explica. Las estadísticas agrupan por ese nombre.
- **D4 · Sin dependencias nuevas.** Gráfico de visitas en SVG propio (una serie, sin leyenda, con
  descripción por barra y tabla equivalente); distribución de servicios con barras horizontales.
- **Secciones:** resumen con estadísticas reales (citas de los próximos 7 días, visitas por semana de
  las últimas 12, servicios más reservados en 90 días, clientes que repiten en 12 meses), clientes
  (búsqueda, ficha, supresión RGPD), servicios y categorías, profesionales (servicios, horario semanal,
  ausencias), horarios (horario comercial con jornada partida y días de cierre), configuración
  (contacto, reglas de reserva, datos legales del titular) y usuarios (rol y alta o baja).
- **Permisos:** `customers:read` (propietario y equipo); `customers:delete`, `catalog:manage`,
  `team:manage`, `schedule:manage`, `settings:manage` y `users:manage` solo el propietario. Cada
  página y cada acción llama a `requireAdmin(permiso)` y valida con Zod en el servidor. Nadie se quita
  permisos a sí mismo y siempre queda un propietario activo. Las cuentas se siguen creando con
  `npm run admin:user`.
- **Supresión RGPD desde el panel:** reutiliza la operación de «Eliminar mi cuenta» (anula citas
  futuras, anonimiza, borra consentimientos, cierra sesiones) y deja constancia del administrador en el
  historial de las citas. Pide escribir el correo del cliente para confirmar.
- **Avisos al editar:** al desactivar a un profesional, añadir una ausencia o cerrar un día se avisa de
  las citas ya reservadas afectadas; no se anulan solas (el salón decide).
- **Datos legales:** pasan a editarse en «Configuración»; `src/content/legal.ts` queda como respaldo.
  Los vacíos siguen mostrándose como «[Pendiente: …]» y las páginas legales no se indexan hasta
  completarlos.
- **Seed:** `npm run db:seed` solo crea lo que falta (no pisa lo editado en el panel).
  `npm run db:seed -- --reset` vuelve al contenido de partida: restaura configuración, horarios,
  ausencias y carta, borra lo creado en el panel sin citas y desactiva lo que tenga citas. Lo usan las
  pruebas de base de datos.

### E-031 · Correcciones de la auditoría final (Fase 9, 2026-12-15)

Informe completo: `docs/fase-9-auditoria.md`.

- **Dependencias (D2):** parches menores al día (Next.js 16.5.2, Playwright 1.66, Resend, Supabase,
  Prettier…). Las versiones mayores (TypeScript 7, ESLint 10, Prisma 8 en beta) quedan fuera por
  cambios incompatibles. `npm audit`: 0 vulnerabilidades.
- **Zod fuera de las páginas que no lo necesitan.** El banner de cookies, el Beauty Advisor y la
  cabecera arrastraban Zod (≈110 KB sin comprimir) a todas las páginas solo para leer la cookie de
  consentimiento y unas constantes. Ahora: la cookie se valida a mano (`consent.ts`), los esquemas
  del asistente viven en `advisor-schemas.ts` (solo servidor; una comprobación en compilación
  garantiza que coinciden con los tipos públicos de `advisor-api.ts`) y la ruta de «Mi cuenta» está
  en `account-paths.ts`. Zod solo se descarga en Reservar y Contacto, que lo usan en sus formularios.
- **Fuentes solo con el subconjunto «latin».** Cubre todo el español (tildes, ñ, ü, ¿¡, «», €);
  «latin-ext» duplicaba los archivos precargados (de 6 a 3 por página).
- **Banner de cookies en el HTML estático.** Antes aparecía al terminar de cargar el JavaScript y,
  en móvil, era el elemento más grande de la pantalla: retrasaba el LCP casi 3 s. Ahora viene en el
  HTML, al principio del documento; un script en línea del `<head>` marca `data-consent="decided"`
  si ya hay decisión y el CSS lo oculta antes de pintar (sin parpadeo). Sin JavaScript no se muestra
  (sus botones no funcionarían). Si la cookie existe pero no es válida, React retira la marca y el
  banner vuelve a verse.
- **Primeras fotos sin carga diferida** en Servicios (primera ficha) y Galería (dos primeras).
- **Imagen para compartir** en todas las páginas: `public/images/branding/og-elvorea.jpg`
  (1200 × 630, recorte de la foto del hero con el rótulo del salón). Los perfiles del Beauty Challenge
  mantienen la suya. La portada declara su URL canónica.
- **Botones flotantes y hero en móvil.** En pantallas de 390 × 844 el botón «Elvorea IA» tapaba
  «Reservar cita» y el «Reservar» flotante tapaba «Ver servicios». Mientras los botones del hero están
  en pantalla, los flotantes se ocultan en móvil (`useHeroActionsVisible`) y vuelven al desplazarse.
- **Logotipo con «reducir movimiento».** El reflejo quieto caía sobre la «O», que casi desaparecía
  sobre el crema. La versión quieta usa un degradado de oro sin reflejo; el reflejo solo existe en la
  versión animada. En alto contraste se usa el color del sistema.

### E-032 · Preparación para producción (Fase 10, 2026-12-15)

Guía: `docs/despliegue.md`.

- **D1 · Vercel Pro** (el equipo de Lowbit Kode), región Dublín (`vercel.json`). El plan Hobby solo
  permite uso personal o no comercial, y una demo comercial queda en zona gris.
- **D2 · Supabase gratuito**, en el mismo proyecto que ya usa el panel. Se asume que se pausa tras 7
  días sin actividad; el plan Pro lo evita si hiciera falta.
- **D3 · Sentry** (`@sentry/nextjs`, plan gratuito), mismo criterio de privacidad que Lowbit Kode:
  sin datos personales, sin cuerpo, cookies, cabeceras ni usuario, y **URL sin parámetros**. En el
  navegador el SDK se descarga en un momento libre, tras cargar la página: la carga inicial sigue en
  ≈ 194 KB comprimidos (sin esto subía a 226 KB). Se excluye el código de trazas y de grabación de
  sesiones. Sin DSN no se envía nada (desarrollo y pruebas).
- **D4 · Sin dominio**, se despliega una vista previa y la publicación abierta espera al dominio:
  Resend solo entrega a la cuenta del propietario, así que los visitantes no recibirían el código de
  acceso.
- **Base de producción desde el ordenador del propietario:** `npm run prod:db:deploy`,
  `prod:db:seed` y `prod:admin:user` leen las credenciales de `.env.production.local` (fuera de
  Git), muestran el servidor de destino y se niegan si apunta a local. Nunca se migra durante la
  compilación.
- **`admin:user -- link`:** la cuenta de Supabase Auth es la misma para todas las bases del
  proyecto; en una base nueva solo se registra en `admin_users`, conservando contraseña y 2FA.
- **`npm run check:deploy -- <url>`:** comprobación de solo lectura de un despliegue (páginas,
  cabeceras de seguridad, 404, panel, robots, API de la app, origen de la API y enlaces a
  `localhost`).

- **Actualización (2026-12-16):** el propietario ya tiene el dominio **elvorea.online** y el proyecto va
  en el equipo Pro de Vercel. D4 queda resuelto cuando Resend verifique el dominio; la guía
  `docs/despliegue.md` está escrita para él. Primer despliegue: `elvorea-omega.vercel.app`,
  `check:deploy` sin fallos.

### E-033 · Aviso de demostración en una ventana al entrar

- **Decisión:** la franja fija de la cabecera (E-002) se sustituye por una ventana pequeña que aparece
  al entrar, con el lenguaje del sello del hero y del botón «Elvorea IA» (disco crema, aro champagne,
  «E» en oro y el texto «DEMOSTRACIÓN · ELVOREA» girando). Se cierra con la X, con «Entendido» o con
  Escape. El pie y los formularios siguen avisando siempre.
- **Por qué así:** el propietario quería el aviso fuera de la cabecera y más visible al entrar.
  - `<dialog open>` **no modal** y en el HTML estático: se pinta con la página, sin esperar al
    JavaScript, no roba el foco ni bloquea la navegación, y los botones `method="dialog"` la
    cierran incluso sin JavaScript.
  - Al cerrarla, una **cookie de sesión** técnica (`elvorea_aviso_demo`, sin caducidad: dura hasta
    cerrar el navegador) y un script del `<head>` la ocultan antes de pintar en el resto de la
    visita, igual que el banner de cookies (E-031). En la próxima visita vuelve a avisar. Figura en
    la política de cookies.
- **Corrección asociada:** la regla que bloquea el desplazamiento de fondo pasa de
  `html:has(dialog[open])` a `html:has(dialog:modal)`; con la primera, la ventana abierta dejaba la
  página sin desplazamiento en todos los dispositivos.
- **Pruebas:** `tests/e2e/demo-notice.spec.ts` (aparece, la página se desplaza, axe, X, «Entendido», Escape y que no vuelve
  en otras páginas). El resto de pruebas E2E la dan por cerrada con esa cookie en
  `playwright.config.ts`.

### E-034 · Tarea programada diaria y datos legales del titular (cierre de la Fase 10)

- **Tarea diaria** (`/api/cron/daily`, Vercel Cron a las 04:00 UTC, incluido en el plan Pro). Resuelve
  P-001 a P-003:
  - sus consultas mantienen activo el proyecto de Supabase (el plan gratuito lo pausa tras 7 días
    sin actividad);
  - borra los mensajes de contacto de más de 12 meses (y sus consentimientos, en cascada);
  - borra los códigos de acceso caducados hace más de un día y las sesiones caducadas;
  - anonimiza (hasta 50 por día) a los clientes sin citas en los últimos 12 meses, reutilizando la
    supresión de «Mi cuenta»: la cita queda para estadísticas, sin datos personales. No toca a los
    miembros del Beauty Club, que se unieron de forma expresa y pueden salir cuando quieran.
- **Seguridad:** solo responde con `Authorization: Bearer <CRON_SECRET>` (comparación en tiempo
  constante); sin el secreto configurado no se ejecuta. `CRON_SECRET` es opcional en el esquema de
  variables para no romper un despliegue que aún no lo tenga.
- **Datos legales:** el propietario indica que el titular es el mismo que el de lowbitkode.com
  (persona física). Van en `src/content/legal.ts` (respaldo y valor inicial) y se han escrito en la
  base de producción sin sobrescribir nada editado en el panel. Al estar completos, las páginas
  legales entran en el sitemap; la web sigue sin indexarse (`NEXT_PUBLIC_ALLOW_INDEXING=false`).
  Nueva versión de la política de privacidad: 2026-12-18.

## Pendientes

Resueltos en la Fase 10 (E-034): P-001, P-002 y P-003.

### P-001 · Pausa de Supabase Free por inactividad (resuelto, E-034)

- Propuesta: tarea programada diaria (Vercel Cron, incluido en el plan Hobby) que llama a `/api/health`, que hace una consulta real a la base de datos. Así el proyecto nunca acumula 7 días sin actividad. Se completa con una página de error elegante si la base no responde. Se implementa y verifica en la Fase 10, revisando antes las condiciones vigentes de Supabase y Vercel.

### P-002 · Borrado automático de los mensajes de contacto a los 12 meses (resuelto, E-034)

- La política de privacidad fija 12 meses como máximo. Hoy el propietario puede borrarlos a mano desde el panel. El borrado automático se añadirá a la misma tarea programada de P-001 (Fase 10).

### P-003 · Limpieza de códigos, sesiones caducadas y datos de reservas antiguos (resuelto, E-034)

- Los códigos y sesiones caducados ya no sirven (se comprueba la fecha), pero las filas quedan en la base. La política fija 12 meses desde la última cita para los datos de reserva (supresión o anonimización). Ambas limpiezas se añadirán a la tarea programada de P-001 (Fase 10).
