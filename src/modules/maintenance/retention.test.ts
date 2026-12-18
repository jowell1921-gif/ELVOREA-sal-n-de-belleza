import { describe, expect, it } from "vitest";

import { isAuthorizedCronRequest, retentionCutoffs } from "./retention";

describe("plazos de conservación", () => {
  it("conserva 12 meses y borra los códigos un día después de caducar", () => {
    const { retainedSince, expiredCodesBefore } = retentionCutoffs(
      new Date("2026-12-18T04:00:00Z"),
    );
    expect(retainedSince.toISOString()).toBe("2025-12-18T04:00:00.000Z");
    expect(expiredCodesBefore.toISOString()).toBe("2026-12-17T04:00:00.000Z");
  });
});

describe("autorización de la tarea programada", () => {
  const secret = "s".repeat(32);

  it("solo acepta el secreto exacto en la cabecera de Vercel", () => {
    expect(isAuthorizedCronRequest(`Bearer ${secret}`, secret)).toBe(true);
    expect(isAuthorizedCronRequest(`Bearer ${secret}x`, secret)).toBe(false);
    expect(isAuthorizedCronRequest(secret, secret)).toBe(false);
    expect(isAuthorizedCronRequest(null, secret)).toBe(false);
  });

  it("sin secreto configurado nadie puede lanzarla", () => {
    expect(isAuthorizedCronRequest("Bearer ", undefined)).toBe(false);
    expect(isAuthorizedCronRequest("Bearer undefined", undefined)).toBe(false);
  });
});
