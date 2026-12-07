import { defineConfig } from "prisma/config";

// En desarrollo las variables salen de .env.local; en Vercel y en CI ya vienen del entorno.
for (const file of [".env.local", ".env"]) {
  try {
    process.loadEnvFile(file);
  } catch {
    // Archivo ausente: no es un error.
  }
}

/**
 * Las migraciones usan la conexión directa (DIRECT_URL): el pooler de Supabase en modo transacción
 * no admite las operaciones de migración. La aplicación usa DATABASE_URL (pooler).
 * Nunca se usa `prisma migrate dev` (ver scripts/new-migration.mjs).
 */
export default defineConfig({
  schema: "prisma/schema.prisma",
  migrations: { path: "prisma/migrations", seed: "tsx prisma/seed.ts" },
  datasource: {
    url: process.env["DIRECT_URL"] ?? process.env["DATABASE_URL"],
  },
});
