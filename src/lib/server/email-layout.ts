import { salon } from "@/content/salon";

import { escapeHtml, singleLine, type EmailContent } from "./mailer";

/**
 * Plantilla de los correos que recibe el cliente: marca, texto, tabla de datos opcional y aviso de
 * demostración (E-002). Todo valor se escapa: aquí llegan datos escritos por personas.
 * HTML con estilos en línea y tablas, lo único que respetan todos los clientes de correo.
 */
export interface CustomerEmail {
  subject: string;
  heading: string;
  paragraphs: string[];
  /** Datos destacados (p. ej. la cita): etiqueta y valor. */
  rows?: [string, string][];
  /** Texto grande y espaciado (p. ej. el código de acceso). */
  highlight?: string;
}

const DEMO_NOTICE = `${salon.name} es un salón ficticio: esta web es un proyecto de demostración. Ninguna cita es real.`;

export function renderCustomerEmail(email: CustomerEmail): EmailContent {
  const rows = email.rows ?? [];
  const text = [
    email.heading,
    "",
    ...(email.highlight ? [email.highlight, ""] : []),
    ...email.paragraphs.flatMap((paragraph) => [paragraph, ""]),
    ...rows.map(([label, value]) => `${label}: ${value}`),
    ...(rows.length ? [""] : []),
    "—",
    DEMO_NOTICE,
  ].join("\n");

  const html = `<!doctype html>
<html lang="es"><body style="margin:0;background:#f5f0e8;color:#191817;font-family:Georgia,'Times New Roman',serif">
<table role="presentation" width="100%" cellpadding="0" cellspacing="0"><tr><td align="center" style="padding:32px 16px">
<table role="presentation" width="100%" cellpadding="0" cellspacing="0" style="max-width:560px;background:#ffffff;border:1px solid #d8c8b5">
<tr><td style="padding:28px 32px 0;font-size:20px;letter-spacing:6px">${escapeHtml(salon.name)}</td></tr>
<tr><td style="padding:20px 32px 0;font-size:26px;line-height:1.25">${escapeHtml(email.heading)}</td></tr>
${email.highlight ? `<tr><td style="padding:24px 32px 0"><div style="font-family:Arial,sans-serif;font-size:34px;letter-spacing:10px;font-weight:bold;background:#f5f0e8;padding:16px;text-align:center">${escapeHtml(email.highlight)}</div></td></tr>` : ""}
${email.paragraphs
  .map(
    (paragraph) =>
      `<tr><td style="padding:16px 32px 0;font-family:Arial,sans-serif;font-size:15px;line-height:1.6">${escapeHtml(paragraph)}</td></tr>`,
  )
  .join("\n")}
${
  rows.length
    ? `<tr><td style="padding:20px 32px 0"><table role="presentation" width="100%" cellpadding="8" cellspacing="0" style="font-family:Arial,sans-serif;font-size:15px;border-top:1px solid #d8c8b5">${rows
        .map(
          ([label, value]) =>
            `<tr><td style="color:#6b625a;border-bottom:1px solid #eee5d9;width:38%">${escapeHtml(label)}</td><td style="border-bottom:1px solid #eee5d9">${escapeHtml(value)}</td></tr>`,
        )
        .join("")}</table></td></tr>`
    : ""
}
<tr><td style="padding:28px 32px 28px;font-family:Arial,sans-serif;font-size:12px;line-height:1.5;color:#6b625a">${escapeHtml(DEMO_NOTICE)}</td></tr>
</table></td></tr></table></body></html>`;

  return { subject: singleLine(email.subject), text, html };
}
