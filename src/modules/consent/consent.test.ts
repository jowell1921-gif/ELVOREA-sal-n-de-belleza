import { describe, expect, it } from "vitest";

import {
  acceptAll,
  buildConsentCookie,
  CONSENT_COOKIE,
  CONSENT_DECIDED_SCRIPT,
  CONSENT_MAX_AGE_SECONDS,
  createConsent,
  parseConsent,
  rejectAll,
  serializeConsent,
} from "./consent";

const now = new Date("2026-12-06T10:00:00.000Z");

describe("consentimiento de cookies", () => {
  it("aceptar y rechazar activan o desactivan todo lo opcional", () => {
    expect(acceptAll(now).externalMedia).toBe(true);
    expect(rejectAll(now).externalMedia).toBe(false);
  });

  it("recupera la decisión guardada en la cookie", () => {
    const consent = createConsent({ externalMedia: true }, now);
    const header = `otra=1; ${CONSENT_COOKIE}=${serializeConsent(consent)}; mas=2`;
    expect(parseConsent(header)).toEqual(consent);
  });

  it("sin cookie no hay decisión (se vuelve a preguntar)", () => {
    expect(parseConsent("")).toBeNull();
    expect(parseConsent("otra=1")).toBeNull();
  });

  it("descarta cookies manipuladas o de otra versión de la política", () => {
    expect(parseConsent(`${CONSENT_COOKIE}=no-es-json`)).toBeNull();
    expect(parseConsent(`${CONSENT_COOKIE}=%7B%22externalMedia%22%3Atrue%7D`)).toBeNull();
    const oldVersion = encodeURIComponent(
      JSON.stringify({ version: 0, externalMedia: true, decidedAt: now.toISOString() }),
    );
    expect(parseConsent(`${CONSENT_COOKIE}=${oldVersion}`)).toBeNull();
  });

  it("construye la cookie con caducidad, SameSite y Secure solo en HTTPS", () => {
    const cookie = buildConsentCookie(rejectAll(now), true);
    expect(cookie).toContain(`Max-Age=${CONSENT_MAX_AGE_SECONDS}`);
    expect(cookie).toContain("SameSite=Lax");
    expect(cookie).toContain("Path=/");
    expect(cookie).toContain("Secure");
    expect(buildConsentCookie(rejectAll(now), false)).not.toContain("Secure");
  });

  it("el script del <head> marca la página solo si existe la cookie de decisión", () => {
    const run = (cookie: string) => {
      const attributes: Record<string, string> = {};
      const document = {
        cookie,
        documentElement: {
          setAttribute: (name: string, value: string) => (attributes[name] = value),
        },
      };
      new Function("document", CONSENT_DECIDED_SCRIPT)(document);
      return attributes["data-consent"];
    };
    expect(run(`otra=1; ${CONSENT_COOKIE}=x`)).toBe("decided");
    expect(run("otra=1")).toBeUndefined();
    expect(run(`no_${CONSENT_COOKIE}=x`)).toBeUndefined();
  });

  it("rechaza fechas que no son ISO 8601 en UTC", () => {
    const bad = encodeURIComponent(JSON.stringify({ ...rejectAll(now), decidedAt: "6/12/2026" }));
    expect(parseConsent(`${CONSENT_COOKIE}=${bad}`)).toBeNull();
  });
});
