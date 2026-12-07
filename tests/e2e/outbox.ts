import { existsSync, readdirSync, readFileSync } from "node:fs";
import { join } from "node:path";

/** Carpeta donde la web de pruebas guarda los correos en lugar de enviarlos (EMAIL_OUTBOX_DIR). */
export const E2E_OUTBOX_DIR = join(process.cwd(), "test-results", "e2e-outbox");

interface OutboxEmail {
  to: string;
  subject: string;
  text: string;
}

function readOutbox(): OutboxEmail[] {
  if (!existsSync(E2E_OUTBOX_DIR)) return [];
  return readdirSync(E2E_OUTBOX_DIR)
    .sort()
    .map((name) => JSON.parse(readFileSync(join(E2E_OUTBOX_DIR, name), "utf8")) as OutboxEmail);
}

/** Último correo enviado a una dirección que cumple la condición (espera hasta 10 s). */
export async function waitForEmail(to: string, match: (email: OutboxEmail) => boolean) {
  for (let attempt = 0; attempt < 50; attempt += 1) {
    const found = readOutbox()
      .filter((email) => email.to === to && match(email))
      .at(-1);
    if (found) return found;
    await new Promise((resolve) => setTimeout(resolve, 200));
  }
  throw new Error(`No ha llegado ningún correo a ${to}`);
}

/** Código de acceso del último correo de código enviado a la dirección. */
export async function waitForLoginCode(to: string): Promise<string> {
  const email = await waitForEmail(to, (entry) => /es tu código/.test(entry.subject));
  const code = /^(\d{6}) es tu código/.exec(email.subject)?.[1];
  if (!code) throw new Error("Correo de código sin código");
  return code;
}
