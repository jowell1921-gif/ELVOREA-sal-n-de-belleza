# ELVOREA — Salón de belleza unisex (demo)

Plataforma web de un salón de belleza unisex desarrollada por **Lowbit Kode** como **proyecto de demostración** para su portfolio. El salón, sus precios, su equipo, las opiniones y los datos de contacto son ficticios, y la web lo indica de forma visible.

## Stack

Next.js 16 (App Router) · React 19 · TypeScript estricto · Tailwind CSS 4 · Zod · PostgreSQL + Prisma 7 · Supabase Auth · Upstash Redis · Resend · Cloudflare Turnstile · Vitest · Playwright + axe. En fases posteriores: Gemini. Detalle en `ARCHITECTURE.md`.

## Requisitos

- Node.js ≥ 22.19 (recomendado 24) y npm.
- Docker Desktop (PostgreSQL local para desarrollo y pruebas).

## Instalación

```bash
npm install
cp .env.example .env.local   # genera IP_HASH_SECRET (el comando está en el archivo)
npm run db:up                # PostgreSQL en Docker (puerto 5434, bases elvorea_dev y elvorea_test)
npm run db:deploy            # aplica las migraciones
npm run db:seed              # crea el catálogo, el equipo y el horario de la demo (no pisa lo editado en el panel)
npm run dev                  # http://localhost:3000
```

Sin más configuración la web funciona entera: el contacto y las reservas se guardan en la base local, usan las claves de prueba de Turnstile y los correos (incluido el código de acceso de la reserva) se muestran en la consola en lugar de enviarse.

### Panel de administración (`/admin`)

Necesita un proyecto gratuito de Supabase (solo para el inicio de sesión):

1. Crea el proyecto en [supabase.com](https://supabase.com) (región UE).
2. En **Authentication → Sign In / Providers**, desactiva «Allow new users to sign up»: las cuentas solo se crean con el script.
3. En **Project Settings → API Keys** copia la URL, la clave «Publishable» y la «Secret» en `.env.local` (`NEXT_PUBLIC_SUPABASE_URL`, `NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY`, `SUPABASE_SECRET_KEY`).
4. Crea tu cuenta: `npm run admin:user -- create tu@correo.es OWNER`. El script muestra una contraseña temporal.
5. Entra en `/admin/acceso`, configura una app de autenticación (Google Authenticator, 1Password…) con el código QR y cambia la contraseña en «Mi cuenta».

Otras órdenes: `list`, `reset-password <correo>`, `reset-mfa <correo>` (móvil perdido), `deactivate <correo>` y `activate <correo>`.

**Beauty Club:** `npm run db:seed` crea los niveles (Essential 1, Premium 4 y VIP 8 visitas en 12 meses) y los beneficios en borrador. El propietario los ajusta y aprueba en `/admin/beauty-club`; la clientela consulta su nivel, sus citas y sus datos en `/mi-cuenta`, entrando con el código por correo.

## Scripts

| Script                                                             | Qué hace                                                                                                                                    |
| ------------------------------------------------------------------ | ------------------------------------------------------------------------------------------------------------------------------------------- |
| `npm run dev`                                                      | Servidor de desarrollo (regenera antes el manifiesto de imágenes)                                                                           |
| `npm run build` / `npm start`                                      | Compilación y servidor de producción                                                                                                        |
| `npm run typecheck`                                                | Tipos de rutas + TypeScript                                                                                                                 |
| `npm run lint`                                                     | ESLint                                                                                                                                      |
| `npm run format` / `format:check`                                  | Prettier                                                                                                                                    |
| `npm test`                                                         | Pruebas unitarias y de componentes (Vitest)                                                                                                 |
| `npm run test:e2e`                                                 | Pruebas de navegador en móvil, tablet y escritorio, con accesibilidad (Playwright + axe). La primera vez: `npx playwright install chromium` |
| `npm run images:manifest`                                          | Detecta las imágenes existentes en `public/images/`                                                                                         |
| `npm run db:up`                                                    | Arranca PostgreSQL en Docker                                                                                                                |
| `npm run db:deploy`                                                | Aplica las migraciones pendientes                                                                                                           |
| `npm run db:seed`                                                  | Crea los datos de la demo que falten desde `src/content/`; no pisa lo editado en el panel. Con `-- --reset`, vuelve al contenido de partida |
| `npm run db:new-migration -- x`                                    | Genera una migración comparando la base local con `prisma/schema.prisma`                                                                    |
| `npm run test:db`                                                  | Pruebas de integración con PostgreSQL (usa `DATABASE_URL_TEST`, que se vacía)                                                               |
| `npm run admin:user -- …`                                          | Crea y gestiona las cuentas del panel                                                                                                       |
| `npm run check:deploy -- <url>`                                    | Comprueba un despliegue (páginas, cabeceras, panel, API) sin modificar nada                                                                 |
| `npm run prod:db:deploy` / `prod:db:seed` / `prod:admin:user -- …` | Migraciones, contenido inicial y usuarios del panel en la base de **producción** (lee `.env.production.local`; ver `docs/despliegue.md`)    |
| `npm run docs:api`                                                 | Regenera `docs/api/openapi.json` y `docs/flutter/errores.md` desde el código (una prueba falla si no están al día)                          |

## Imágenes

Las imágenes se generan con IA y se añaden a `public/images/`. Instrucciones, nombres de archivo y prompts en `IMAGE_ASSETS.md`.

## Variables de entorno

Documentadas en `.env.example`. Las privadas nunca llevan el prefijo `NEXT_PUBLIC_`.

El Beauty Advisor usa `GEMINI_API_KEY` (Google AI Studio, nivel gratuito, sin facturación). Es
opcional: sin ella el asistente responde en modo básico con información fija de la web.

## Despliegue

Previsto en Vercel (región UE) en la Fase 10. Se documentará en `docs/despliegue.md`.

## Documentación

- `PROJECT_STATUS.md`: estado actual, problemas conocidos y próximos pasos.
- `ARCHITECTURE.md`: estructura y reglas de la arquitectura.
- `docs/decisiones.md`: registro de decisiones técnicas.
- `docs/fase-0-auditoria.md`: auditoría y plan inicial.
- `docs/api/README.md` y `docs/api/openapi.json`: API REST `/api/v1` para la app móvil (E-021).
- `docs/flutter/`: guía de integración de la app Flutter (acceso, errores, reglas de negocio, ejemplos reales).
