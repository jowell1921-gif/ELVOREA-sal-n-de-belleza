import { defineConfig, devices } from "@playwright/test";

import { getTestDatabaseUrl } from "./tests/db/test-database";
import { DEMO_NOTICE_COOKIE } from "./src/modules/demo/demo-notice";
import { E2E_OUTBOX_DIR } from "./tests/e2e/outbox";

const PORT = 3200;
const TEST_DATABASE_URL = getTestDatabaseUrl();

export default defineConfig({
  testDir: "./tests/e2e",
  globalSetup: "./tests/e2e/global-setup.ts",
  fullyParallel: true,
  forbidOnly: !!process.env.CI,
  retries: process.env.CI ? 1 : 0,
  reporter: [["list"], ["html", { open: "never" }]],
  use: {
    baseURL: `http://localhost:${PORT}`,
    trace: "on-first-retry",
    // La ventana de demostración se da por cerrada (E-033) para que no tape la página en el resto
    // de pruebas; tests/e2e/demo-notice.spec.ts la prueba sin esta cookie.
    storageState: {
      cookies: [
        {
          name: DEMO_NOTICE_COOKIE,
          value: "closed",
          domain: "localhost",
          path: "/",
          expires: -1,
          httpOnly: false,
          secure: false,
          sameSite: "Lax",
        },
      ],
      origins: [],
    },
  },
  // Tamaños representativos: móvil pequeño, tablet y escritorio.
  projects: [
    { name: "mobile", use: { ...devices["Pixel 7"], viewport: { width: 360, height: 780 } } },
    {
      name: "tablet",
      use: { ...devices["Desktop Chrome"], viewport: { width: 820, height: 1180 } },
    },
    {
      name: "desktop",
      use: { ...devices["Desktop Chrome"], viewport: { width: 1440, height: 900 } },
    },
  ],
  webServer: {
    // Se prueba la compilación de producción, no el servidor de desarrollo.
    command: `npm run build && npm run start -- --port ${PORT}`,
    url: `http://localhost:${PORT}`,
    reuseExistingServer: !process.env.CI,
    timeout: 240_000,
    // Configuración aislada: base de pruebas, claves de PRUEBA de Turnstile y sin correo ni Upstash
    // (se usan sus versiones locales). Nunca credenciales reales.
    env: {
      NEXT_PUBLIC_SITE_URL: `http://localhost:${PORT}`,
      NEXT_PUBLIC_ALLOW_INDEXING: "false",
      DATABASE_URL: TEST_DATABASE_URL,
      DIRECT_URL: TEST_DATABASE_URL,
      IP_HASH_SECRET: "e2e-ip-hash-secret-0123456789abcdef",
      NEXT_PUBLIC_TURNSTILE_SITE_KEY: "1x00000000000000000000AA",
      TURNSTILE_SECRET_KEY: "1x0000000000000000000000000000000AA",
      RESEND_API_KEY: "",
      EMAIL_FROM: "",
      SALON_NOTIFICATION_EMAIL: "salon@example.com",
      // Los correos se guardan en archivos: las pruebas leen de ahí el código de acceso.
      EMAIL_OUTBOX_DIR: E2E_OUTBOX_DIR,
      UPSTASH_REDIS_REST_URL: "",
      UPSTASH_REDIS_REST_TOKEN: "",
      // Supabase ficticio: sin sesión no se hace ninguna llamada de red, y permite comprobar que el
      // panel redirige al acceso. El inicio de sesión real se verifica a mano con un proyecto real.
      NEXT_PUBLIC_SUPABASE_URL: "https://e2e-placeholder.supabase.co",
      NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY: "sb_publishable_e2e_placeholder",
      SUPABASE_SECRET_KEY: "",
      // Beauty Advisor sin clave: las pruebas usan el modo básico y nunca llaman a Gemini.
      GEMINI_API_KEY: "",
    },
  },
});
