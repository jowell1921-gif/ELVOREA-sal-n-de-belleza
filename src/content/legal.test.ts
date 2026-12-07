import { describe, expect, it } from "vitest";

import { isLegalEntityComplete, legalEntity, legalValue, PENDING_PATTERN } from "./legal";
import { getLegalDocument, type LegalBlock } from "./legal-texts";

const blockText = (block: LegalBlock): string[] => {
  if (typeof block === "string") return [block];
  if ("list" in block) return block.list;
  return block.table.rows.flat();
};

describe("datos legales", () => {
  it("marca como pendiente un dato que falta, sin inventarlo", () => {
    expect(legalValue(null, "NIF")).toBe("[Pendiente: NIF]");
    expect(legalValue("12345678Z", "NIF")).toBe("12345678Z");
  });

  it("solo considera completo al titular con todos los datos", () => {
    expect(
      isLegalEntityComplete({ holderName: "A", taxId: "B", postalAddress: "C", contactEmail: "D" }),
    ).toBe(true);
    expect(
      isLegalEntityComplete({
        holderName: "A",
        taxId: null,
        postalAddress: "C",
        contactEmail: "D",
      }),
    ).toBe(false);
  });

  it("los textos muestran marcas de pendiente mientras falten datos del titular", () => {
    const text = getLegalDocument("legalNotice")
      .flatMap((section) => section.blocks.flatMap(blockText))
      .join(" ");
    const hasPending = [...text.matchAll(PENDING_PATTERN)].length > 0;
    expect(hasPending).toBe(!isLegalEntityComplete(legalEntity));
  });

  it("la política de cookies declara la cookie de consentimiento y el mapa", () => {
    const text = getLegalDocument("cookies")
      .flatMap((section) => section.blocks.flatMap(blockText))
      .join(" ");
    expect(text).toContain("elvorea_consent");
    expect(text).toContain("OpenStreetMap");
  });
});
