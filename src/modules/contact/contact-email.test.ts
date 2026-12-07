import { describe, expect, it } from "vitest";

import { buildContactNotificationEmail } from "./contact-email";

describe("correo de aviso de contacto", () => {
  const email = buildContactNotificationEmail(
    {
      name: "Ana\r\nBcc: x@y.es",
      email: "ana@correo.es",
      topic: "beauty-club",
      message: "<b>Hola</b> & adiós",
      dedupeKey: "a".repeat(64),
      consent: { policyVersion: "v1", ipHash: null },
    },
    "id-1",
  );

  it("muestra el motivo legible y la referencia", () => {
    expect(email.text).toContain("Motivo: Beauty Club");
    expect(email.text).toContain("Referencia: id-1");
    expect(email.text).toContain("Teléfono: —");
  });

  it("escapa el HTML y no permite inyectar cabeceras por el asunto", () => {
    expect(email.html).toContain("&lt;b&gt;Hola&lt;/b&gt; &amp; adiós");
    expect(email.html).not.toContain("<b>Hola</b>");
    expect(email.subject).not.toMatch(/[\r\n]/);
  });
});
