import { describe, expect, it } from "vitest";

import { contactSchema, type ContactInput } from "./contact-schema";

const valid: ContactInput = {
  name: "Ana López",
  email: "ana@correo.es",
  phone: "",
  topic: "servicios",
  message: "Quería saber si hacéis mechas sin amoniaco.",
  privacy: true,
  website: "",
};

const fails = (override: Partial<ContactInput>) =>
  !contactSchema.safeParse({ ...valid, ...override }).success;

describe("contactSchema", () => {
  it("acepta un mensaje válido y recorta espacios", () => {
    const result = contactSchema.parse({ ...valid, name: "  Ana López  " });
    expect(result.name).toBe("Ana López");
  });

  it("acepta teléfonos españoles e internacionales, y vacío", () => {
    expect(fails({ phone: "600 123 456" })).toBe(false);
    expect(fails({ phone: "+34 600-123-456" })).toBe(false);
    expect(fails({ phone: "" })).toBe(false);
  });

  it.each<[string, Partial<ContactInput>]>([
    ["nombre demasiado corto", { name: "A" }],
    ["correo inválido", { email: "ana@" }],
    ["teléfono con letras", { phone: "600abc123" }],
    ["teléfono demasiado corto", { phone: "1234" }],
    ["mensaje demasiado corto", { message: "Hola" }],
    ["mensaje demasiado largo", { message: "a".repeat(1501) }],
    ["sin aceptar la privacidad", { privacy: false }],
    ["campo trampa relleno (bot)", { website: "https://spam.example" }],
  ])("rechaza: %s", (_label, override) => {
    expect(fails(override)).toBe(true);
  });

  it("explica el error en español", () => {
    const result = contactSchema.safeParse({ ...valid, privacy: false });
    expect(result.success).toBe(false);
    if (!result.success) {
      expect(result.error.issues[0]?.message).toMatch(/política de privacidad/);
    }
  });
});
