import { salon } from "@/content/salon";
import { formatDuration, formatPrice } from "@/lib/format";
import { renderCustomerEmail } from "@/lib/server/email-layout";
import { escapeHtml, singleLine, type EmailContent } from "@/lib/server/mailer";

import type { BookingSummary } from "./booking-api";
import { formatLocalDateLong } from "./booking-format";

const address = `${salon.address.street}, ${salon.address.postalCode} ${salon.address.city}`;

function appointmentRows(booking: BookingSummary): [string, string][] {
  return [
    ["Servicio", booking.serviceName],
    ["Profesional", booking.professionalName],
    ["Fecha", formatLocalDateLong(booking.date)],
    ["Hora", booking.time],
    ["Duración", formatDuration(booking.durationMinutes)],
    ["Precio", formatPrice(booking.priceCents, booking.priceFrom)],
    ["Dirección", address],
    ["Referencia", booking.reference],
  ];
}

/** Al cliente, nada más pedir la cita: queda pendiente hasta que el salón la confirme. */
export function buildBookingReceivedEmail(
  booking: BookingSummary,
  firstName: string,
): EmailContent {
  return renderCustomerEmail({
    subject: `Hemos recibido tu solicitud de cita · ${booking.reference}`,
    heading: `Gracias, ${firstName}`,
    paragraphs: [
      "Hemos recibido tu solicitud de cita. El salón la revisará y te escribirá para confirmarla.",
      "Puedes consultarla o anularla desde «Mi cuenta» en la web, con este mismo correo. Para cambiarla, responde a este correo indicando la referencia.",
    ],
    rows: appointmentRows(booking),
  });
}

/** Al cliente, cuando el salón confirma o cancela la cita. */
export function buildBookingStatusEmail(
  booking: BookingSummary,
  firstName: string,
  status: "CONFIRMED" | "CANCELLED",
): EmailContent {
  return status === "CONFIRMED"
    ? renderCustomerEmail({
        subject: `Cita confirmada · ${formatLocalDateLong(booking.date)}, ${booking.time}`,
        heading: `Tu cita está confirmada, ${firstName}`,
        paragraphs: [
          "Te esperamos. Si no puedes venir, avísanos con antelación para dejar la hora libre a otra persona.",
        ],
        rows: appointmentRows(booking),
      })
    : renderCustomerEmail({
        subject: `Cita cancelada · ${booking.reference}`,
        heading: `Tu cita se ha cancelado, ${firstName}`,
        paragraphs: [
          "El salón ha cancelado esta cita. Si quieres, puedes reservar otra hora desde la web.",
        ],
        rows: appointmentRows(booking),
      });
}

/** Aviso interno al salón: título, filas y enlace al panel (sin el diseño de marca del cliente). */
function renderSalonNotice(
  title: string,
  rows: [string, string][],
  adminUrl: string,
): EmailContent {
  const text = [
    title,
    "",
    ...rows.map(([label, value]) => `${label}: ${value}`),
    "",
    `Gestionarla en el panel: ${adminUrl}`,
  ].join("\n");
  const html = `<!doctype html><html lang="es"><body style="font-family:system-ui,sans-serif;color:#191817;background:#f5f0e8;padding:24px">
<h1 style="font-size:18px;font-weight:600">${escapeHtml(title)}</h1>
<table cellpadding="6" style="border-collapse:collapse">${rows
    .map(
      ([label, value]) =>
        `<tr><th align="left" style="color:#5a544d;font-weight:500">${escapeHtml(label)}</th><td style="white-space:pre-wrap">${escapeHtml(value)}</td></tr>`,
    )
    .join("")}</table>
<p><a href="${escapeHtml(adminUrl)}">Gestionarla en el panel</a></p>
</body></html>`;
  return { subject: "", text, html };
}

type SalonCustomer = { firstName: string; lastName: string; email: string; phone: string };

/** Aviso interno al salón de una solicitud nueva, con enlace al panel. */
export function buildSalonBookingEmail(
  booking: BookingSummary,
  customer: SalonCustomer & { notes?: string },
  adminUrl: string,
): EmailContent {
  const rows: [string, string][] = [
    ["Cliente", `${customer.firstName} ${customer.lastName}`],
    ["Correo", customer.email],
    ["Teléfono", customer.phone],
    ...appointmentRows(booking).filter(([label]) => label !== "Dirección"),
    ["Observaciones", customer.notes ?? "—"],
  ];
  return {
    ...renderSalonNotice(
      "Nueva solicitud de cita desde la web (pendiente de confirmar).",
      rows,
      adminUrl,
    ),
    subject: singleLine(
      `Nueva cita: ${booking.serviceName} · ${formatLocalDateLong(booking.date)}, ${booking.time}`,
    ),
  };
}

/** Al cliente, cuando anula él mismo la cita desde «Mi cuenta». */
export function buildCustomerCancelledEmail(
  booking: BookingSummary,
  firstName: string,
): EmailContent {
  return renderCustomerEmail({
    subject: `Has anulado tu cita · ${booking.reference}`,
    heading: `Cita anulada, ${firstName}`,
    paragraphs: [
      "Hemos anulado la cita que nos indicaste. La hora queda libre para otra persona.",
      "Si quieres, puedes reservar otra cuando te venga bien desde la web.",
    ],
    rows: appointmentRows(booking),
  });
}

/** Aviso interno al salón: el cliente ha anulado la cita desde «Mi cuenta». */
export function buildSalonCancellationEmail(
  booking: BookingSummary,
  customer: SalonCustomer,
  adminUrl: string,
): EmailContent {
  const rows: [string, string][] = [
    ["Cliente", `${customer.firstName} ${customer.lastName}`],
    ["Correo", customer.email],
    ["Teléfono", customer.phone],
    ...appointmentRows(booking).filter(([label]) => label !== "Dirección"),
  ];
  return {
    ...renderSalonNotice(
      "El cliente ha anulado esta cita desde «Mi cuenta». La hora vuelve a estar libre.",
      rows,
      adminUrl,
    ),
    subject: singleLine(
      `Cita anulada: ${booking.serviceName} · ${formatLocalDateLong(booking.date)}, ${booking.time}`,
    ),
  };
}
