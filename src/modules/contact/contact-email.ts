import { escapeHtml, singleLine, type EmailContent } from "@/lib/server/mailer";

import type { NewContactMessage } from "./contact-repository";
import { contactTopics } from "./contact-schema";

const topicLabel = (topic: NewContactMessage["topic"]) =>
  contactTopics.find((entry) => entry.value === topic)?.label ?? topic;

/** Correo interno que avisa al salón de un mensaje nuevo. La respuesta va directa al cliente. */
export function buildContactNotificationEmail(
  message: NewContactMessage,
  messageId: string,
): EmailContent {
  const rows: [string, string][] = [
    ["Nombre", message.name],
    ["Correo", message.email],
    ["Teléfono", message.phone ?? "—"],
    ["Motivo", topicLabel(message.topic)],
    ["Referencia", messageId],
  ];

  const text = [
    "Nuevo mensaje desde el formulario de contacto de la web.",
    "",
    ...rows.map(([label, value]) => `${label}: ${value}`),
    "",
    "Mensaje:",
    message.message,
  ].join("\n");

  const html = `<!doctype html><html lang="es"><body style="font-family:system-ui,sans-serif;color:#191817;background:#f5f0e8;padding:24px">
<h1 style="font-size:18px;font-weight:600">Nuevo mensaje de contacto</h1>
<table cellpadding="6" style="border-collapse:collapse">${rows
    .map(
      ([label, value]) =>
        `<tr><th align="left" style="color:#5a544d;font-weight:500">${escapeHtml(label)}</th><td>${escapeHtml(value)}</td></tr>`,
    )
    .join("")}</table>
<h2 style="font-size:16px;font-weight:600">Mensaje</h2>
<p style="white-space:pre-wrap">${escapeHtml(message.message)}</p>
</body></html>`;

  return {
    subject: singleLine(`Nuevo mensaje: ${topicLabel(message.topic)} · ${message.name}`),
    text,
    html,
  };
}
