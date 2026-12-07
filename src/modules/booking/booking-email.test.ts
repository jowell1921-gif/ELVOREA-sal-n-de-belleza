import { describe, expect, it } from "vitest";

import { buildLoginCodeEmail } from "@/modules/customer-auth/customer-auth-email";

import {
  buildBookingReceivedEmail,
  buildBookingStatusEmail,
  buildSalonBookingEmail,
} from "./booking-email";

const booking = {
  reference: "ABCD1234",
  serviceName: "Corte <b>",
  professionalName: "Lucía",
  date: "2026-12-08",
  time: "10:00",
  durationMinutes: 75,
  priceCents: 3850,
  priceFrom: true,
};

describe("correos de reserva", () => {
  it("el cliente recibe todos los datos de la cita y el aviso de demostración", () => {
    const email = buildBookingReceivedEmail(booking, "Ana");
    expect(email.text).toContain("Fecha: martes, 8 de diciembre de 2026");
    expect(email.text).toContain("Duración: 1 h 15 min");
    // Intl separa el símbolo con un espacio irrompible.
    expect(email.text).toMatch(/Precio: desde 38,50\s€/);
    expect(email.text).toContain("Ninguna cita es real");
    expect(email.html).toContain("Corte &lt;b&gt;");
    expect(email.html).not.toContain("Corte <b>");
  });

  it("la confirmación y la cancelación tienen asuntos distintos y de una línea", () => {
    const confirmed = buildBookingStatusEmail(booking, "Ana\nBcc: x", "CONFIRMED");
    const cancelled = buildBookingStatusEmail(booking, "Ana", "CANCELLED");
    expect(confirmed.subject).toMatch(/^Cita confirmada/);
    expect(cancelled.subject).toMatch(/^Cita cancelada/);
    expect(confirmed.subject).not.toMatch(/[\r\n]/);
  });

  it("el aviso al salón incluye el cliente y el enlace al panel, escapados", () => {
    const email = buildSalonBookingEmail(
      booking,
      {
        firstName: "Ana",
        lastName: "<script>",
        email: "ana@correo.es",
        phone: "600",
        notes: "Pelo largo",
      },
      "https://elvorea.example/admin/citas/1",
    );
    expect(email.text).toContain("Gestionarla en el panel: https://elvorea.example/admin/citas/1");
    expect(email.html).toContain("&lt;script&gt;");
    expect(email.text).toContain("Observaciones: Pelo largo");
  });

  it("el código de acceso va en el asunto y en el cuerpo", () => {
    const email = buildLoginCodeEmail("042817");
    expect(email.subject).toMatch(/^042817 es tu código/);
    expect(email.html).toContain("042817");
    expect(email.text).toContain("Caduca en 10 minutos");
  });
});
