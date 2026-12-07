import { describe, expect, it } from "vitest";

import {
  initialWizardState,
  wizardReducer,
  type CatalogIndex,
  type WizardState,
} from "./booking-wizard-state";

const catalog: CatalogIndex = {
  categoryOfService: (slug) => (slug === "corte-mujer" ? "peluqueria-femenina" : undefined),
  professionalsOfService: (slug) => (slug === "corte-mujer" ? ["lucia", "marco"] : []),
};

const booking = {
  reference: "ABCD1234",
  serviceName: "Corte",
  professionalName: "Lucía",
  date: "2026-12-08",
  time: "10:00",
  durationMinutes: 45,
  priceCents: 3800,
  priceFrom: false,
};

describe("estado inicial desde la URL", () => {
  it("sin parámetros empieza por la especialidad", () => {
    expect(initialWizardState({}, catalog)).toEqual({ step: 1 });
  });

  it("con servicio salta a elegir profesional; con servicio y profesional, a la fecha", () => {
    expect(initialWizardState({ service: "corte-mujer" }, catalog)).toMatchObject({
      step: 3,
      categorySlug: "peluqueria-femenina",
    });
    expect(
      initialWizardState({ service: "corte-mujer", professional: "lucia" }, catalog),
    ).toMatchObject({
      step: 4,
      professionalSlug: "lucia",
    });
  });

  it("ignora valores que no existen o que no encajan", () => {
    expect(initialWizardState({ service: "inventado" }, catalog)).toEqual({ step: 1 });
    expect(initialWizardState({ service: "corte-mujer", professional: "eva" }, catalog).step).toBe(
      3,
    );
    expect(initialWizardState({ professional: "lucia" }, catalog)).toEqual({
      step: 1,
      professionalSlug: "lucia",
    });
  });
});

describe("avance del asistente", () => {
  const full: WizardState = {
    step: 6,
    categorySlug: "peluqueria-femenina",
    serviceSlug: "corte-mujer",
    professionalSlug: null,
    date: "2026-12-08",
    time: "10:00",
  };

  it("cambiar una elección anterior anula las que dependen de ella", () => {
    expect(wizardReducer(full, { type: "service", slug: "otro" })).toEqual({
      step: 3,
      categorySlug: "peluqueria-femenina",
      serviceSlug: "otro",
      professionalSlug: null,
    });
    expect(wizardReducer(full, { type: "date", date: "2026-12-09" })).toMatchObject({
      step: 5,
      date: "2026-12-09",
      time: undefined,
    });
  });

  it("solo permite volver atrás, nunca saltar pasos", () => {
    expect(wizardReducer(full, { type: "goTo", step: 2 }).step).toBe(2);
    expect(wizardReducer({ step: 2 }, { type: "goTo", step: 5 }).step).toBe(2);
  });

  it("si la hora se ocupa, vuelve a la elección de hora con un aviso", () => {
    expect(wizardReducer(full, { type: "slotTaken" })).toMatchObject({
      step: 5,
      time: undefined,
      notice: "slotTaken",
    });
  });

  it("tras confirmar, no se puede volver atrás; solo empezar otra reserva", () => {
    const done = wizardReducer(full, { type: "completed", booking });
    expect(done.step).toBe(7);
    expect(wizardReducer(done, { type: "goTo", step: 4 }).step).toBe(7);
    expect(wizardReducer(done, { type: "restart" })).toEqual({ step: 1 });
  });
});
