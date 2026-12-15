// Gestión de usuarios del panel de administración (no hay registro público).
//
// Uso:
//   npm run admin:user -- create <correo> [OWNER|STAFF]    Crea la cuenta con una contraseña temporal
//   npm run admin:user -- link <correo> [OWNER|STAFF]      Da acceso a una cuenta de Supabase que ya
//                                                         existe (p. ej. en la base de producción, E-032)
//   npm run admin:user -- reset-password <correo>         Genera una nueva contraseña temporal
//   npm run admin:user -- reset-mfa <correo>              Borra su app de autenticación (móvil perdido)
//   npm run admin:user -- deactivate <correo>             Retira el acceso (conserva su historial)
//   npm run admin:user -- activate <correo>               Devuelve el acceso
//   npm run admin:user -- list                            Lista los usuarios del panel
//
// Necesita en .env.local: NEXT_PUBLIC_SUPABASE_URL, SUPABASE_SECRET_KEY (clave secreta de Supabase,
// solo para este script: nunca en Vercel ni en el navegador) y DIRECT_URL o DATABASE_URL.
// La contraseña temporal se muestra UNA vez en esta terminal: cámbiala en «Mi cuenta» al entrar.
import { randomBytes } from "node:crypto";

import { createClient } from "@supabase/supabase-js";
import pg from "pg";

try {
  process.loadEnvFile(".env.local");
} catch {
  // Variables ya en el entorno.
}

const [command, rawEmail, rawRole] = process.argv.slice(2);
const email = rawEmail?.trim().toLowerCase();
const ROLES = ["OWNER", "STAFF"];

/** Error esperado (mensaje para la persona). Se lanza en lugar de `process.exit` para cerrar antes la
 * conexión con la base de datos: salir con conexiones abiertas hace fallar Node en Windows. */
class CommandError extends Error {}

function fail(message) {
  throw new CommandError(message);
}

function requireEnv(name) {
  const value = process.env[name]?.trim();
  if (!value) fail(`Falta ${name} en .env.local`);
  return value;
}

/** Contraseña temporal: 24 caracteres aleatorios (~144 bits). */
function temporaryPassword() {
  return randomBytes(18).toString("base64url");
}

const db = new pg.Client({
  connectionString: process.env.DIRECT_URL?.trim() || requireEnv("DATABASE_URL"),
});
await db.connect();

function supabaseAdmin() {
  const url = requireEnv("NEXT_PUBLIC_SUPABASE_URL");
  // Error frecuente: copiar la dirección del panel (supabase.com/dashboard/...) en lugar de la del proyecto.
  if (!/^https:\/\/[a-z0-9]+\.supabase\.co\/?$/.test(url)) {
    fail(
      "NEXT_PUBLIC_SUPABASE_URL debe ser la URL del proyecto: https://<id-del-proyecto>.supabase.co",
    );
  }
  return createClient(url, requireEnv("SUPABASE_SECRET_KEY"), {
    auth: { persistSession: false, autoRefreshToken: false },
  }).auth.admin;
}

async function findAdmin() {
  if (!email) fail("Indica el correo.");
  const { rows } = await db.query(
    'SELECT id, email, role, active FROM "admin_users" WHERE email = $1',
    [email],
  );
  if (!rows[0]) fail(`No existe ningún usuario del panel con el correo ${email}.`);
  return rows[0];
}

try {
  switch (command) {
    case "create": {
      if (!email || !email.includes("@")) fail("Indica un correo válido.");
      const role = (rawRole ?? "STAFF").toUpperCase();
      if (!ROLES.includes(role)) fail(`Rol no válido. Usa: ${ROLES.join(" o ")}.`);
      const password = temporaryPassword();
      const { data, error } = await supabaseAdmin().createUser({
        email,
        password,
        email_confirm: true,
      });
      if (error) {
        fail(
          error.code === "email_exists"
            ? `Ya existe una cuenta de Supabase con ${email}.`
            : `Supabase: ${error.message}`,
        );
      }
      await db.query(
        `INSERT INTO "admin_users" (id, email, role, active, "createdAt", "updatedAt")
         VALUES ($1, $2, $3, true, now(), now())`,
        [data.user.id, email, role],
      );
      console.log(`✔ Usuario del panel creado: ${email} (${role})`);
      console.log(`  Contraseña temporal (solo se muestra ahora): ${password}`);
      console.log(
        "  Entra en /admin/acceso, configura la app de autenticación y cambia la contraseña en «Mi cuenta».",
      );
      break;
    }
    case "link": {
      // La cuenta de Supabase Auth es compartida por todas las bases de datos del proyecto: en una
      // base nueva (producción) solo falta registrarla en admin_users. Conserva contraseña y 2FA.
      if (!email || !email.includes("@")) fail("Indica un correo válido.");
      const role = (rawRole ?? "STAFF").toUpperCase();
      if (!ROLES.includes(role)) fail(`Rol no válido. Usa: ${ROLES.join(" o ")}.`);
      const auth = supabaseAdmin();
      let found = null;
      for (let page = 1; !found; page++) {
        const { data, error } = await auth.listUsers({ page, perPage: 200 });
        if (error) fail(`Supabase: ${error.message}`);
        found =
          data.users.find((user) => user.email?.toLowerCase() === email.toLowerCase()) ?? null;
        if (data.users.length < 200) break;
      }
      if (!found) fail(`No hay ninguna cuenta de Supabase con ${email}. Usa «create».`);
      const result = await db.query(
        `INSERT INTO "admin_users" (id, email, role, active, "createdAt", "updatedAt")
         VALUES ($1, $2, $3, true, now(), now())
         ON CONFLICT DO NOTHING`,
        [found.id, email, role],
      );
      console.log(
        result.rowCount
          ? `✔ Acceso concedido en esta base de datos: ${email} (${role}). Entra con tu contraseña y tu app de autenticación.`
          : `✔ ${email} ya tenía acceso en esta base de datos.`,
      );
      break;
    }
    case "reset-password": {
      const admin = await findAdmin();
      const password = temporaryPassword();
      const { error } = await supabaseAdmin().updateUserById(admin.id, { password });
      if (error) fail(`Supabase: ${error.message}`);
      console.log(`✔ Nueva contraseña temporal para ${email} (solo se muestra ahora): ${password}`);
      break;
    }
    case "reset-mfa": {
      const admin = await findAdmin();
      const auth = supabaseAdmin();
      const { data, error } = await auth.mfa.listFactors({ userId: admin.id });
      if (error) fail(`Supabase: ${error.message}`);
      for (const factor of data.factors) {
        const result = await auth.mfa.deleteFactor({ id: factor.id, userId: admin.id });
        if (result.error) fail(`Supabase: ${result.error.message}`);
      }
      console.log(
        `✔ Se han borrado ${data.factors.length} factores de ${email}. Al entrar configurará uno nuevo.`,
      );
      break;
    }
    case "deactivate":
    case "activate": {
      const admin = await findAdmin();
      const active = command === "activate";
      if (!active && admin.role === "OWNER") {
        const { rows } = await db.query(
          `SELECT count(*)::int AS n FROM "admin_users" WHERE role = 'OWNER' AND active AND id <> $1`,
          [admin.id],
        );
        if (rows[0].n === 0) fail("No se puede desactivar al último propietario activo.");
      }
      await db.query('UPDATE "admin_users" SET active = $1, "updatedAt" = now() WHERE id = $2', [
        active,
        admin.id,
      ]);
      console.log(`✔ ${email} ${active ? "activado" : "desactivado"}.`);
      break;
    }
    case "list": {
      const { rows } = await db.query(
        'SELECT email, role, active, "createdAt" FROM "admin_users" ORDER BY "createdAt"',
      );
      if (rows.length === 0) console.log("No hay usuarios del panel.");
      for (const row of rows) {
        console.log(`${row.active ? "●" : "○"} ${row.email} · ${row.role}`);
      }
      break;
    }
    default:
      fail(
        "Comando no válido. Usa: create, reset-password, reset-mfa, deactivate, activate o list.",
      );
  }
} catch (error) {
  if (!(error instanceof CommandError)) throw error;
  console.error(`✖ ${error.message}`);
  process.exitCode = 1;
} finally {
  await db.end();
}
