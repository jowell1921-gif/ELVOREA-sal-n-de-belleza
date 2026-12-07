// Crea una migración comparando la base de datos local (DIRECT_URL) con prisma/schema.prisma.
// Se usa en lugar de `prisma migrate dev`, cuya base temporal («shadow») no puede reproducir la
// migración que protege la tabla interna de Prisma. Uso: npm run db:new-migration -- nombre_en_ingles
// Después: revisar el SQL generado y aplicarlo con `npm run db:deploy`. Las tablas nuevas necesitan
// RLS y la retirada de permisos (ver la migración constraints_and_security).
import { execFileSync } from "node:child_process";
import { mkdirSync, writeFileSync } from "node:fs";

const name = process.argv[2];
if (!name || !/^[a-z0-9_]+$/.test(name)) {
  console.error(
    "✖ Indica un nombre en minúsculas y con guiones bajos, p. ej.: add_closure_reasons",
  );
  process.exit(1);
}
const stamp = new Date().toISOString().replace(/\D/g, "").slice(0, 14);
const dir = `prisma/migrations/${stamp}_${name}`;
const sql = execFileSync(
  "npx",
  [
    "prisma",
    "migrate",
    "diff",
    "--from-config-datasource",
    "--to-schema",
    "prisma/schema.prisma",
    "--script",
  ],
  { encoding: "utf8", shell: true },
);
if (!sql.trim() || sql.includes("empty migration")) {
  console.log("Sin cambios: el esquema y la base de datos ya coinciden.");
  process.exit(0);
}
mkdirSync(dir, { recursive: true });
writeFileSync(`${dir}/migration.sql`, sql);
console.log(`✔ Migración creada en ${dir}/migration.sql. Revísala y aplica con npm run db:deploy.`);
