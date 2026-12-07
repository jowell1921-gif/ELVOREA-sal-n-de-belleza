import { mkdirSync, writeFileSync } from "node:fs";
import { join } from "node:path";

import { Resend } from "resend";

/** Contenido de un correo, en texto plano y HTML. */
export interface EmailContent {
  subject: string;
  text: string;
  html: string;
}

export interface OutgoingEmail extends EmailContent {
  to: string;
  replyTo?: string;
}

/** Envío de correos transaccionales. Contacto (Fase 3) y reservas (Fase 4) dependen de esto. */
export interface Mailer {
  /** Lanza un error si el proveedor rechaza el envío: quien llama decide cómo tratarlo. */
  send(email: OutgoingEmail): Promise<void>;
}

export function createResendMailer(config: { apiKey: string; from: string }): Mailer {
  const resend = new Resend(config.apiKey);
  return {
    async send({ to, replyTo, subject, text, html }) {
      const { error } = await resend.emails.send({
        from: config.from,
        to,
        subject,
        text,
        html,
        ...(replyTo ? { replyTo } : {}),
      });
      if (error) throw new Error(`Resend: ${error.name}`);
    },
  };
}

/**
 * Versión de desarrollo: no envía nada; solo indica en la consola que habría un correo. No escribe
 * datos personales (ni destinatario ni contenido) en el registro.
 */
export function createConsoleMailer(): Mailer {
  return {
    async send({ subject }) {
      console.info(`[elvorea] (desarrollo) correo no enviado: «${subject}»`);
    },
  };
}

/**
 * Buzón de pruebas: guarda cada correo como JSON en una carpeta local. Lo usan las pruebas E2E para
 * leer el código de acceso. Solo fuera de producción (el entorno lo prohíbe allí).
 */
export function createFileOutboxMailer(directory: string): Mailer {
  mkdirSync(directory, { recursive: true });
  let sequence = 0;
  return {
    async send({ to, subject, text }) {
      sequence += 1;
      const name = `${Date.now()}-${process.pid}-${sequence}.json`;
      writeFileSync(join(directory, name), JSON.stringify({ to, subject, text }));
    },
  };
}

/** Escapa los caracteres especiales de HTML: los datos de un formulario nunca se insertan sin escapar. */
export function escapeHtml(value: string): string {
  return value
    .replaceAll("&", "&amp;")
    .replaceAll("<", "&lt;")
    .replaceAll(">", "&gt;")
    .replaceAll('"', "&quot;")
    .replaceAll("'", "&#39;");
}

/** Elimina saltos de línea: impide inyectar cabeceras a través del asunto. */
export function singleLine(value: string): string {
  return value.replace(/[\r\n]+/g, " ").trim();
}
