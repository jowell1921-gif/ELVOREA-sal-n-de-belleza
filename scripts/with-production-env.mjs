// Ejecuta un comando contra la base de datos de PRODUCCIÓN (Fase 10, E-032).
// Uso: node scripts/with-production-env.mjs npm run db:deploy
//
// Lee las credenciales de `.env.production.local` (excluido de Git por `.env*`), para no tener que
// pegarlas en la terminal ni en ningún chat. Las variables de ese archivo tienen prioridad sobre
// `.env.local` porque los scripts del proyecto no sobrescriben las que ya existen.
import { spawnSync } from "node:child_process";
import { existsSync } from "node:fs";

const FILE = ".env.production.local";
const command = process.argv.slice(2);

if (command.length === 0) {
  console.error("Uso: node scripts/with-production-env.mjs <comando>");
  process.exit(1);
}
if (!existsSync(FILE)) {
  console.error(`✖ Falta ${FILE}. Crea el archivo con DATABASE_URL y DIRECT_URL de Supabase.`);
  process.exit(1);
}

process.loadEnvFile(FILE);

const target = process.env.DIRECT_URL ?? process.env.DATABASE_URL ?? "";
let host = "";
try {
  host = new URL(target).hostname;
} catch {
  console.error(`✖ DIRECT_URL o DATABASE_URL de ${FILE} no es una URL válida.`);
  process.exit(1);
}
if (/^(localhost|127\.|0\.0\.0\.0)/.test(host)) {
  console.error(`✖ ${FILE} apunta a ${host}: eso no es producción.`);
  process.exit(1);
}

// Solo el servidor, nunca la contraseña.
console.log(`→ Base de datos de producción: ${host}`);
const result = spawnSync(command[0], command.slice(1), {
  stdio: "inherit",
  shell: true,
  env: process.env,
});
process.exit(result.status ?? 1);
