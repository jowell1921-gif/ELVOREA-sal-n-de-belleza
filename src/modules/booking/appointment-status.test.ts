import { describe, expect, it } from "vitest";

import { allowedTransitions, canTransition, notifiesCustomer } from "./appointment-status";

const past = new Date("2026-12-08T09:00:00Z");
const future = new Date("2026-12-20T09:00:00Z");
const now = new Date("2026-12-10T09:00:00Z");

describe("estados de una cita", () => {
  it("una cita pendiente se confirma o se cancela", () => {
    expect(allowedTransitions("PENDING", future, now)).toEqual(["CONFIRMED", "CANCELLED"]);
  });

  it("completada y no presentado solo cuando la cita ya ha empezado", () => {
    expect(allowedTransitions("CONFIRMED", future, now)).toEqual(["CANCELLED"]);
    expect(allowedTransitions("CONFIRMED", past, now)).toEqual([
      "COMPLETED",
      "NO_SHOW",
      "CANCELLED",
    ]);
  });

  it("permite corregir completada ↔ no presentado, pero no reactivar una cancelada", () => {
    expect(canTransition("COMPLETED", "NO_SHOW", past, now)).toBe(true);
    expect(canTransition("NO_SHOW", "COMPLETED", past, now)).toBe(true);
    expect(allowedTransitions("CANCELLED", future, now)).toEqual([]);
    expect(canTransition("PENDING", "COMPLETED", past, now)).toBe(false);
  });

  it("solo la confirmación y la cancelación se avisan por correo", () => {
    expect(notifiesCustomer("CONFIRMED")).toBe(true);
    expect(notifiesCustomer("CANCELLED")).toBe(true);
    expect(notifiesCustomer("COMPLETED")).toBe(false);
  });
});
