# Fase 10 — Preparación para producción · Informe de cierre

_Cerrada el 2026-12-18. Decisiones E-032, E-033 y E-034._

## Qué queda en producción

| Pieza                 | Estado                                                                                   |
| --------------------- | ---------------------------------------------------------------------------------------- |
| Web                   | https://elvorea.online (Vercel Pro, región Dublín), desplegada desde `main`              |
| Base de datos         | Supabase (Irlanda): 4 migraciones, contenido de partida, acceso del propietario al panel |
| Límites de peticiones | Upstash Redis (`eu-west-1`), claves con el prefijo `elvorea:`                            |
| Antispam              | Turnstile, widget «ELVOREA producción»                                                   |
| Correo                | Resend con el dominio elvorea.online                                                     |
| Asistente             | Gemini, nivel gratuito, sin facturación                                                  |
| Errores               | Sentry, carga diferida en el navegador (E-032)                                           |
| Mantenimiento         | Tarea diaria `/api/cron/daily` a las 04:00 UTC (E-034)                                   |

## Hecho en esta fase

- Sentry, `vercel.json`, scripts de producción (`prod:db:deploy`, `prod:db:seed`,
  `prod:admin:user`) y `check:deploy` (E-032).
- Guía `docs/despliegue.md` para elvorea.online, Vercel Pro y el proyecto de Supabase.
- Ventana de aviso de demostración al entrar, con el sello «E» (E-033). Al probarla se corrigió
  el bloqueo de desplazamiento, que pasa a aplicarse solo a las ventanas modales.
- Tarea programada diaria (E-034, resuelve P-001 a P-003): evita la pausa de Supabase y aplica los
  plazos de conservación de la política de privacidad.
- Datos legales del titular (los de lowbitkode.com), en el código y en la base de producción.

## Verificación

| Comprobación                              | Resultado                                  |
| ----------------------------------------- | ------------------------------------------ |
| Pruebas unitarias                         | 248 superadas                              |
| Pruebas de base de datos                  | 45 superadas (3 nuevas de la tarea diaria) |
| E2E completa (móvil, tablet y escritorio) | 208 superadas, 8 omitidas a propósito      |
| Tipos, lint y formato                     | Sin errores                                |
| `npm audit`                               | Sin vulnerabilidades                       |
| `check:deploy` sobre la web publicada     | Sin fallos                                 |
| PageSpeed Insights (web publicada)        | Rendimiento 99 (medido por el propietario) |

## Pendiente de mantenimiento

1. **`CRON_SECRET` en Vercel** (solo Production), con el valor de `.env.production.local`, y
   volver a desplegar. Sin él la tarea diaria responde 401 y no hace nada.
2. **Dominio principal:** hoy `elvorea.online` redirige a `www.elvorea.online`. La web está
   configurada con `elvorea.online` como dirección canónica: en Vercel → Domains, `www` debe
   redirigir a `elvorea.online` y no al revés.
3. Prueba real de reserva con un correo ajeno y revisión de Sentry en los primeros días.
4. Aprobar en el panel los beneficios del Beauty Club que se quieran publicar.
5. Revisión profesional de los textos legales antes de usarlos en un negocio real.
