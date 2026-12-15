import { execSync } from "node:child_process";

import pg from "pg";

/** URL de la base de pruebas. Se niega a usar algo que no parezca una base LOCAL de pruebas. */
export function getTestDatabaseUrl(): string {
  try {
    process.loadEnvFile(".env.local");
  } catch {
    // En CI las variables vienen del entorno.
  }
  const url = process.env["DATABASE_URL_TEST"];
  if (!url) throw new Error("Falta DATABASE_URL_TEST (ver .env.example)");
  const { hostname, pathname } = new URL(url);
  if (!["localhost", "127.0.0.1"].includes(hostname) || !pathname.includes("test")) {
    throw new Error("DATABASE_URL_TEST debe ser una base local cuyo nombre contenga «test»");
  }
  return url;
}

/** Tablas con datos de personas o de actividad: se vacían antes de cada ejecución de pruebas. */
const ACTIVITY_TABLES = [
  "appointment_status_changes",
  "appointments",
  "consent_records",
  "contact_messages",
  "customers",
  "customer_login_codes",
  "customer_sessions",
  "admin_users",
];

/**
 * Aplica las migraciones pendientes, vacía las tablas de actividad (cada ejecución empieza igual,
 * aunque la anterior fallara a medias) y carga los datos de la demo.
 */
export async function prepareTestDatabase(url: string): Promise<void> {
  const env = { ...process.env, DATABASE_URL: url, DIRECT_URL: url };
  execSync("npx prisma migrate deploy", { stdio: "pipe", env });
  const client = new pg.Client({ connectionString: url });
  await client.connect();
  try {
    await client.query(`TRUNCATE ${ACTIVITY_TABLES.map((name) => `"${name}"`).join(", ")} CASCADE`);
  } finally {
    await client.end();
  }
  // --reset: cada ejecución parte del contenido de partida aunque una prueba editara la carta.
  execSync("npx tsx prisma/seed.ts --reset", { stdio: "pipe", env });
}
