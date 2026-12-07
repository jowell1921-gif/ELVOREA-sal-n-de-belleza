import { describe, expect, it } from "vitest";

import {
  programSchema,
  readTiersForm,
  tiersSchema,
  updateBenefitSchema,
} from "./club-admin-schemas";

function tiersForm(values: Record<string, [string, string, string]>) {
  const form = new FormData();
  for (const [code, [name, description, minVisits]] of Object.entries(values)) {
    form.set(`tier-${code}-name`, name);
    form.set(`tier-${code}-description`, description);
    form.set(`tier-${code}-minVisits`, minVisits);
  }
  return form;
}

describe("condiciones del Beauty Club en el panel", () => {
  it("acepta umbrales crecientes y convierte los números", () => {
    const parsed = tiersSchema.safeParse(
      readTiersForm(
        tiersForm({
          ESSENTIAL: ["Essential", "Desde la primera visita", "1"],
          PREMIUM: ["Premium", "Con constancia", "4"],
          VIP: ["VIP", "El nivel más alto", "8"],
        }),
      ),
    );
    expect(parsed.success).toBe(true);
    expect(parsed.data?.map((tier) => tier.minVisits)).toEqual([1, 4, 8]);
  });

  it("rechaza umbrales que no crecen y nombres vacíos", () => {
    const sameThreshold = tiersSchema.safeParse(
      readTiersForm(
        tiersForm({
          ESSENTIAL: ["Essential", "a", "4"],
          PREMIUM: ["Premium", "b", "4"],
          VIP: ["VIP", "c", "8"],
        }),
      ),
    );
    expect(sameThreshold.error?.issues[0]?.message).toBe(
      "Cada nivel debe pedir más visitas que el anterior.",
    );
    const emptyName = tiersSchema.safeParse(
      readTiersForm(
        tiersForm({ ESSENTIAL: [" ", "a", "1"], PREMIUM: ["P", "b", "4"], VIP: ["V", "c", "8"] }),
      ),
    );
    expect(emptyName.success).toBe(false);
  });

  it("la ventana y la antelación respetan los límites de la base de datos", () => {
    expect(
      programSchema.safeParse({ windowMonths: "12", active: "on", cancellationHours: "24" }).data,
    ).toEqual({ windowMonths: 12, active: true, cancellationHours: 24 });
    expect(
      programSchema.safeParse({ windowMonths: "12", active: null, cancellationHours: "24" }).data
        ?.active,
    ).toBe(false);
    expect(programSchema.safeParse({ windowMonths: "0", cancellationHours: "24" }).success).toBe(
      false,
    );
    expect(programSchema.safeParse({ windowMonths: "12", cancellationHours: "200" }).success).toBe(
      false,
    );
  });

  it("un beneficio solo puede estar en borrador o aprobado", () => {
    const base = { id: "4b3c8a8e-2f5e-4c2b-9a49-3f7f2a5f9e10", title: "T", description: "D" };
    expect(updateBenefitSchema.safeParse({ ...base, status: "APPROVED" }).success).toBe(true);
    expect(updateBenefitSchema.safeParse({ ...base, status: "PUBLISHED" }).success).toBe(false);
  });
});
