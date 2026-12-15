# Guía de despliegue (Fase 10)

Alojamiento: **Vercel** (equipo Pro de Lowbit Kode, región Dublín `dub1`, fijada en `vercel.json`) ·
Base de datos y acceso al panel: **Supabase** (el mismo proyecto que ya usa el panel) · Decisión
E-032.

Nada se publica en producción sin autorización expresa del propietario. Primero se despliega una
**vista previa** (Preview) y se revisa.

> **Límite mientras no haya dominio (D4):** sin un dominio verificado, Resend solo entrega correos a
> la dirección de tu cuenta. Los visitantes no reciben el código de acceso, así que no pueden
> reservar ni entrar en «Mi cuenta». El resto de la web funciona. Se resuelve en el apartado 6.

---

## 1. Cuentas y claves

Usa claves **distintas** de las de desarrollo siempre que el servicio lo permita: si una se filtra,
se anula sin afectar a la otra.

| Servicio                                                      | Qué hacer                                                                                                                                                             | Variables                                                                                                                                   |
| ------------------------------------------------------------- | --------------------------------------------------------------------------------------------------------------------------------------------------------------------- | ------------------------------------------------------------------------------------------------------------------------------------------- |
| **Upstash** (gratis, 500 000 operaciones al mes, sin tarjeta) | Crear una base Redis en la región `eu-west-1` (Irlanda) → pestaña REST API                                                                                            | `UPSTASH_REDIS_REST_URL`, `UPSTASH_REDIS_REST_TOKEN`                                                                                        |
| **Cloudflare Turnstile**                                      | Crear un widget nuevo (modo «Managed»). Hostname: el exacto de Vercel (p. ej. `elvorea.vercel.app`) y, más adelante, el dominio                                       | `NEXT_PUBLIC_TURNSTILE_SITE_KEY`, `TURNSTILE_SECRET_KEY`                                                                                    |
| **Sentry** (gratis, 5 000 errores al mes)                     | Proyecto nuevo de tipo Next.js → Settings → Client Keys (DSN)                                                                                                         | `SENTRY_DSN` y `NEXT_PUBLIC_SENTRY_DSN` (mismo valor)                                                                                       |
| **Supabase**                                                  | Project Settings → Database → Connection string. Authentication → URL Configuration: Site URL = la URL de Vercel. Comprobar que el registro público sigue desactivado | `DATABASE_URL` (Transaction pooler, puerto 6543, con `?pgbouncer=true`), `NEXT_PUBLIC_SUPABASE_URL`, `NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY` |
| **Resend**                                                    | Clave nueva de «solo envío»                                                                                                                                           | `RESEND_API_KEY`, `EMAIL_FROM` (sin dominio: `ELVOREA <onboarding@resend.dev>`), `SALON_NOTIFICATION_EMAIL`                                 |
| **Google AI Studio**                                          | La misma clave del nivel gratuito o una nueva, siempre en un proyecto **sin facturación**                                                                             | `GEMINI_API_KEY`                                                                                                                            |

Además:

- `NEXT_PUBLIC_SITE_URL` = la URL pública (por ahora la de Vercel; luego el dominio).
- `NEXT_PUBLIC_ALLOW_INDEXING` = `false` (la demo no se indexa, E-008).
- `IP_HASH_SECRET`: uno nuevo para producción
  (`node -e "console.log(require('crypto').randomBytes(32).toString('hex'))"`).

**Nunca en Vercel:** `SUPABASE_SECRET_KEY` (solo para gestionar usuarios del panel desde tu
ordenador), `DIRECT_URL`, `DATABASE_URL_TEST` y `EMAIL_OUTBOX_DIR`.

En producción (`VERCEL_ENV=production`) la web se niega a arrancar si falta Resend, Upstash o
Supabase, o si se usa la clave secreta de prueba de Turnstile.

## 2. Base de datos de producción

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

## 3. Proyecto en Vercel

1. Vercel → equipo de Lowbit Kode → Add New → Project → importar
   `jowell1921-gif/ELVOREA-sal-n-de-belleza`. Framework: Next.js (se detecta solo).
2. Settings → Environment Variables: añadir las del apartado 1, marcando **Production** y
   **Preview**.
3. Opcional, para ver los errores de Sentry con el código legible: `SENTRY_ORG`, `SENTRY_PROJECT` y
   `SENTRY_AUTH_TOKEN` (solo en Vercel).

## 4. Primer despliegue (vista previa)

1. Desplegar una **Preview** (cualquier rama distinta de `main`, o «Redeploy» como Preview).
2. Comprobación automática: `npm run check:deploy -- https://<url-de-la-vista-previa>`. Revisa
   páginas, cabeceras de seguridad, 404, panel, robots, API de la app y que no quede ningún enlace a
   `localhost`.
3. Comprobación manual:
   - [ ] Reserva completa con tu correo (el único que recibe correos sin dominio).
   - [ ] Formulario de contacto: llega el aviso al buzón del salón y el mensaje aparece en el panel.
   - [ ] Beauty Advisor responde con Gemini; Beauty Challenge y Beauty Club.
   - [ ] Panel: entrar con segundo factor, cambiar un precio y ver que la web se actualiza.
   - [ ] Sentry: el proyecto recibe eventos (se puede forzar un error de prueba desde su asistente).
4. Rendimiento: medir con [PageSpeed Insights](https://pagespeed.web.dev/) la portada, Servicios,
   Reservar y Beauty Challenge (pendiente de la Fase 9, `docs/fase-9-auditoria.md`).

## 5. Producción

1. Con la autorización del propietario, promover el despliegue a **Production**.
2. Repetir `npm run check:deploy` contra la URL de producción.
3. Si algo falla: Vercel → Deployments → el despliegue anterior → **Instant Rollback**.

## 6. Cuando haya dominio

- Vercel → Settings → Domains: añadir el dominio y `www` (que redirija al principal).
- Resend → Domains: añadir el dominio y crear en el DNS los registros que indica (SPF y DKIM).
  Después, `EMAIL_FROM` con el dominio (p. ej. `ELVOREA <citas@dominio>`).
- Actualizar `NEXT_PUBLIC_SITE_URL`, el Site URL de Supabase y el hostname de Turnstile.
- Completar los datos legales del titular en el panel (Configuración): sin ellos, los textos legales
  muestran «pendiente».
- Indexación (`NEXT_PUBLIC_ALLOW_INDEXING=true`) solo si la web pasa a tener datos reales.

## 7. Mantenimiento

- **Supabase gratuito** pausa el proyecto tras 7 días sin actividad (D2): se reactiva desde su panel.
  El plan Pro (25 $/mes) no se pausa.
- **Migraciones nuevas:** `npm run db:new-migration` en local y, tras probarlas,
  `npm run prod:db:deploy`.
- **Cuotas:** Gemini (nivel gratuito, con tope diario propio `GEMINI_DAILY_LIMIT`), Upstash
  (500 000 operaciones al mes) y Sentry (5 000 errores al mes).
