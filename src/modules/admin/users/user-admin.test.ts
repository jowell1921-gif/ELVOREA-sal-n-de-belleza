import { describe, expect, it } from "vitest";

import { checkUserChange } from "./user-admin";

const owner = { id: "a", role: "OWNER" as const, active: true };
const staff = { id: "b", role: "STAFF" as const, active: true };

describe("usuarios del panel", () => {
  it("impide que un administrador se quite permisos a sí mismo", () => {
    expect(
      checkUserChange({
        actorId: "a",
        target: owner,
        change: { role: "STAFF", active: true },
        activeOwners: 2,
      }),
    ).toEqual({ ok: false, reason: "self" });
  });

  it("siempre deja al menos un propietario activo", () => {
    expect(
      checkUserChange({
        actorId: "z",
        target: owner,
        change: { role: "OWNER", active: false },
        activeOwners: 1,
      }),
    ).toEqual({ ok: false, reason: "lastOwner" });
    expect(
      checkUserChange({
        actorId: "z",
        target: owner,
        change: { role: "STAFF", active: true },
        activeOwners: 2,
      }),
    ).toEqual({ ok: true });
  });

  it("permite cambiar el rol o desactivar a otro miembro del equipo", () => {
    expect(
      checkUserChange({
        actorId: "a",
        target: staff,
        change: { role: "STAFF", active: false },
        activeOwners: 1,
      }),
    ).toEqual({ ok: true });
    expect(
      checkUserChange({
        actorId: "a",
        target: staff,
        change: { role: "OWNER", active: true },
        activeOwners: 1,
      }),
    ).toEqual({ ok: true });
  });

  it("guardar sin cambios nunca falla", () => {
    expect(
      checkUserChange({
        actorId: "a",
        target: owner,
        change: { role: "OWNER", active: true },
        activeOwners: 1,
      }),
    ).toEqual({ ok: true });
  });
});
