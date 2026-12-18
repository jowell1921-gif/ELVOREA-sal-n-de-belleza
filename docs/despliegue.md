# Guía de despliegue (Fase 10)

Dominio: **elvorea.online** · Alojamiento: **Vercel** (equipo Pro de Lowbit Kode, región Dublín
`dub1`, fijada en `vercel.json`) · Base de datos y acceso al panel: **Supabase** (el proyecto que ya
usa el panel; plan gratuito) · Decisión E-032.

Nada se publica en producción sin autorización expresa del propietario. Primero se despliega una
**vista previa** (Preview) y se revisa.

ELVOREA sigue siendo una **demostración**: aunque tenga dominio propio, los datos del salón son
ficticios, la web lo avisa y no se indexa en buscadores (E-008).

---

## 1. Dominio y DNS (empezar por aquí)

La verificación del correo puede tardar desde minutos hasta unas horas, así que conviene hacerla
primero. Todos los registros se crean donde estén los DNS de `elvorea.online` (el registrador o
Cloudflare).

- **Correo de envío (Resend):** Resend → Domains → Add domain → `elvorea.online` (región UE). Crear
  en el DNS los registros que indica (SPF, DKIM y, si lo propone, el MX del subdominio de envío) y
  pulsar «Verify». Hasta que aparezca **Verified**, Resend solo entrega a la dirección de tu cuenta.
- **Buzón del salón (`hola@elvorea.online`):** reenvío gratuito a tu correo personal (Cloudflare
  Email Routing o el reenvío del registrador). Recibe los mensajes de contacto y los avisos de citas.
- **Web (Vercel):** se conecta en el apartado 4, cuando el proyecto ya exista en Vercel.

## 2. Cuentas y claves

Usa claves **distintas** de las de desarrollo siempre que el servicio lo permita: si una se filtra,
se anula sin afectar a la otra.

| Servicio                                                      | Qué hacer                                                                                                                                                                                                                     | Variables                                                                                                                                   |
| ------------------------------------------------------------- | ----------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- | ------------------------------------------------------------------------------------------------------------------------------------------- |
| **Resend**                                                    | Con el dominio verificado (apartado 1), crear una clave nueva de «solo envío»                                                                                                                                                 | `RESEND_API_KEY`, `EMAIL_FROM` = `ELVOREA <citas@elvorea.online>`, `SALON_NOTIFICATION_EMAIL` = `hola@elvorea.online`                       |
| **Upstash** (gratis, 500 000 operaciones al mes, sin tarjeta) | Crear una base Redis en la región `eu-west-1` (Irlanda) → pestaña REST API                                                                                                                                                    | `UPSTASH_REDIS_REST_URL`, `UPSTASH_REDIS_REST_TOKEN`                                                                                        |
| **Cloudflare Turnstile**                                      | Crear un widget nuevo (modo «Managed») con los hostnames `elvorea.online` y `www.elvorea.online`. Para probar la vista previa de Vercel, añadir también su hostname exacto (p. ej. `elvorea-git-main-lowbit-kode.vercel.app`) | `NEXT_PUBLIC_TURNSTILE_SITE_KEY`, `TURNSTILE_SECRET_KEY`                                                                                    |
| **Sentry** (gratis, 5 000 errores al mes)                     | Proyecto nuevo de tipo Next.js → Settings → Client Keys (DSN)                                                                                                                                                                 | `SENTRY_DSN` y `NEXT_PUBLIC_SENTRY_DSN` (mismo valor)                                                                                       |
| **Supabase**                                                  | Project Settings → Database → Connection string. Authentication → URL Configuration: **Site URL** = `https://elvorea.online`. Comprobar que el registro público sigue desactivado                                             | `DATABASE_URL` (Transaction pooler, puerto 6543, con `?pgbouncer=true`), `NEXT_PUBLIC_SUPABASE_URL`, `NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY` |
| **Google AI Studio**                                          | La misma clave del nivel gratuito o una nueva, siempre en un proyecto **sin facturación**                                                                                                                                     | `GEMINI_API_KEY`                                                                                                                            |

Además:

- `NEXT_PUBLIC_SITE_URL` = `https://elvorea.online` (sin barra final).
- `NEXT_PUBLIC_ALLOW_INDEXING` = `false` (la demo no se indexa, E-008).
- `IP_HASH_SECRET`: uno nuevo para producción
  (`node -e "console.log(require('crypto').randomBytes(32).toString('hex'))"`).

**Nunca en Vercel:** `SUPABASE_SECRET_KEY` (solo para gestionar usuarios del panel desde tu
ordenador), `DIRECT_URL`, `DATABASE_URL_TEST` y `EMAIL_OUTBOX_DIR`.

En producción (`VERCEL_ENV=production`) la web se niega a arrancar si falta Resend, Upstash o
Supabase, o si se usa la clave secreta de prueba de Turnstile.

## 3. Base de datos de producción

Las migraciones se aplican **desde tu ordenador**, nunca durante la compilación en Vercel.

1. Crea en la carpeta del proyecto el archivo `.env.production.local` (Git lo ignora) con:

   ```
   DATABASE_URL=<Transaction pooler de Supabase, puerto 6543, con ?pgbouncer=true>
   DIRECT_URL=<Session pooler de Supabase, puerto 5432>
   ```

2. Aplica las migraciones: `npm run prod:db:deploy`.
3. Carga el contenido de partida (carta, equipo, horario, club): `npm run prod:db:seed`. Solo crea lo
   que falta: nunca borra lo editado en el panel. **Nunca** uses `-- --reset` en producción.
4. Da acceso al panel a tu cuenta (ya existe en Supabase, así que se vincula; conserva tu contraseña y
   tu app de autenticación): `npm run prod:admin:user -- link <tu-correo> OWNER`.

Los tres comandos muestran el servidor de destino antes de empezar y se niegan si apunta a tu
ordenador.

## 4. Proyecto en Vercel

1. Vercel → equipo **Pro** de Lowbit Kode → Add New → Project → importar
   `jowell1921-gif/ELVOREA-sal-n-de-belleza`. Framework: Next.js (se detecta solo).
2. Settings → Environment Variables: añadir las del apartado 2, marcando **Production** y
   **Preview**.
3. Settings → Domains: añadir `elvorea.online` y `www.elvorea.online` (este último redirige al
   primero). Vercel indica los registros DNS exactos (normalmente un `A` para el dominio raíz y un
   `CNAME` para `www`); crearlos donde estén los DNS. El certificado HTTPS se emite solo.
4. Opcional, para ver los errores de Sentry con el código legible: `SENTRY_ORG`, `SENTRY_PROJECT` y
   `SENTRY_AUTH_TOKEN` (solo en Vercel).

## 5. Primer despliegue (vista previa)

1. Desplegar una **Preview** (cualquier rama distinta de `main`, o «Redeploy» como Preview).
2. Comprobación automática: `npm run check:deploy -- https://<url-de-la-vista-previa>`. Revisa
   páginas, cabeceras de seguridad, 404, panel, robots, API de la app y que no quede ningún enlace a
   `localhost`.
3. Comprobación manual:
   - [ ] Reserva completa con un correo que no sea el tuyo (comprueba que Resend ya entrega a
         cualquiera).
   - [ ] Formulario de contacto: llega el aviso a `hola@elvorea.online` y el mensaje aparece en el
         panel.
   - [ ] Beauty Advisor responde con Gemini; Beauty Challenge y Beauty Club.
   - [ ] Panel: entrar con segundo factor, cambiar un precio y ver que la web se actualiza.
   - [ ] Sentry: el proyecto recibe eventos (se puede forzar un error de prueba desde su asistente).
4. Rendimiento: medir con [PageSpeed Insights](https://pagespeed.web.dev/) la portada, Servicios,
   Reservar y Beauty Challenge (pendiente de la Fase 9, `docs/fase-9-auditoria.md`).

## 6. Producción

1. Con la autorización del propietario, promover el despliegue a **Production**.
2. `npm run check:deploy -- https://elvorea.online` (y comprobar que `www.elvorea.online` redirige).
3. Si algo falla: Vercel → Deployments → el despliegue anterior → **Instant Rollback**.

## 7. Pendiente tras publicar

- Datos legales del titular: completos desde el 2026-12-18 (E-034); se cambian en el panel
  (Configuración).
- **Tarea programada diaria** (E-034): añadir en Vercel la variable `CRON_SECRET` (solo
  Production) con el valor de `.env.production.local` y volver a desplegar. En Vercel →
  **Settings → Cron Jobs** aparece `/api/cron/daily` (04:00 UTC); con **Run** se lanza a mano y
  en **Logs** se ve el resumen «mantenimiento diario».
- Indexación (`NEXT_PUBLIC_ALLOW_INDEXING=true`) solo si la web pasa a tener datos reales.

## 8. Mantenimiento

- **Supabase gratuito** pausa el proyecto tras 7 días sin actividad (D2): la tarea diaria lo evita.
  Si aun así se pausa, se reactiva desde su panel.
  El plan Pro (25 $/mes) no se pausa. El plan gratuito permite 2 proyectos activos; ahora se usa 1.
- **Migraciones nuevas:** `npm run db:new-migration` en local y, tras probarlas,
  `npm run prod:db:deploy`.
- **Cuotas:** Gemini (nivel gratuito, con tope diario propio `GEMINI_DAILY_LIMIT`), Upstash
  (500 000 operaciones al mes), Resend (plan gratuito) y Sentry (5 000 errores al mes).
