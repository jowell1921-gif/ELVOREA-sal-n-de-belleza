import { describe, expect, it } from "vitest";

import { can, decideAdminAccess, type StoredAdmin } from "./access";
import { loginSchema, mfaVerifySchema } from "./auth-schemas";
import { parseMessageFilters } from "./messages/message-admin-schemas";
import { isPublicAdminPath } from "./paths";

const owner: StoredAdmin = { id: "u1", email: "ana@salon.es", role: "OWNER", active: true };

describe("acceso al panel", () => {
  it("sin sesión o con sesión anónima pide iniciar sesión", () => {
    expect(decideAdminAccess(null, owner).kind).toBe("login");
    expect(decideAdminAccess({ sub: "u1", aal: "aal2", is_anonymous: true }, owner).kind).toBe(
      "login",
    );
  });

  it("sin el segundo factor pide verificación, aunque la cuenta sea válida", () => {
    expect(decideAdminAccess({ sub: "u1", aal: "aal1" }, owner).kind).toBe("mfa");
  });

  it("con sesión completa solo entra quien está dado de alta y activo", () => {
    expect(decideAdminAccess({ sub: "u1", aal: "aal2" }, owner)).toEqual({
      kind: "granted",
      admin: { id: "u1", email: "ana@salon.es", role: "OWNER" },
    });
    expect(decideAdminAccess({ sub: "u1", aal: "aal2" }, null).kind).toBe("forbidden");
    expect(decideAdminAccess({ sub: "u1", aal: "aal2" }, { ...owner, active: false }).kind).toBe(
      "forbidden",
    );
    expect(decideAdminAccess({ sub: "otro", aal: "aal2" }, owner).kind).toBe("forbidden");
  });

  it("solo el propietario puede borrar mensajes", () => {
    const staff = { id: "u2", email: "eq@salon.es", role: "STAFF" as const };
    expect(can(staff, "messages:read")).toBe(true);
    expect(can(staff, "messages:delete")).toBe(false);
    expect(can(owner, "messages:delete")).toBe(true);
  });

  it("solo la página de acceso es pública", () => {
    expect(isPublicAdminPath("/admin/acceso")).toBe(true);
    expect(isPublicAdminPath("/admin")).toBe(false);
    expect(isPublicAdminPath("/admin/mensajes")).toBe(false);
  });
});

describe("formularios de acceso", () => {
  it("normaliza el correo y valida el código de 6 dígitos", () => {
    expect(loginSchema.parse({ email: " Ana@Salon.ES ", password: "x" }).email).toBe(
      "ana@salon.es",
    );
    const factorId = "6f1c2b9e-0d3a-4f5b-9c1e-2a7b8c9d0e1f";
    expect(mfaVerifySchema.parse({ factorId, code: "123 456" }).code).toBe("123456");
    expect(mfaVerifySchema.safeParse({ factorId, code: "12345" }).success).toBe(false);
  });
});

describe("filtros de la bandeja", () => {
  it("ignora valores manipulados en la URL en lugar de fallar", () => {
    expect(parseMessageFilters({ estado: "NEW", q: " ana ", pagina: "2" })).toEqual({
      status: "NEW",
      search: "ana",
      page: 2,
    });
    expect(parseMessageFilters({ estado: "HACK", pagina: "-3", q: "" })).toEqual({
      status: undefined,
      search: undefined,
      page: 1,
    });
  });
});
