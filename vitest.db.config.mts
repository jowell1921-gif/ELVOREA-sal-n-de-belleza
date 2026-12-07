import { fileURLToPath } from "node:url";
import { defineConfig } from "vitest/config";

/**
 * Pruebas de integración con PostgreSQL real (`npm run test:db`). Usan DATABASE_URL_TEST, que se
 * migra y se siembra antes de ejecutarlas. Nunca debe apuntar a una base con datos reales.
 */
export default defineConfig({
  resolve: {
    alias: {
      "@": fileURLToPath(new URL("./src", import.meta.url)),
      "server-only": fileURLToPath(new URL("./tests/db/server-only-stub.ts", import.meta.url)),
    },
  },
  test: {
    environment: "node",
    include: ["tests/db/**/*.test.ts"],
    globalSetup: ["./tests/db/global-setup.ts"],
    // Comparten base de datos: se ejecutan en serie.
    fileParallelism: false,
    testTimeout: 20_000,
  },
});
