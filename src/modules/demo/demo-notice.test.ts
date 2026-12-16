import { describe, expect, it } from "vitest";

import {
  buildDemoNoticeCookie,
  DEMO_NOTICE_CLOSED_SCRIPT,
  DEMO_NOTICE_COOKIE,
} from "./demo-notice";

describe("aviso de demostración", () => {
  it("la cookie es de sesión (sin caducidad) y Secure solo en HTTPS", () => {
    const cookie = buildDemoNoticeCookie(true);
    expect(cookie).toContain(`${DEMO_NOTICE_COOKIE}=closed`);
    expect(cookie).not.toMatch(/Max-Age|Expires/);
    expect(cookie).toContain("Secure");
    expect(buildDemoNoticeCookie(false)).not.toContain("Secure");
  });

  it("el script del <head> marca la página solo si ya se cerró el aviso", () => {
    const run = (cookie: string) => {
      const attributes: Record<string, string> = {};
      const document = {
        cookie,
        documentElement: {
          setAttribute: (name: string, value: string) => (attributes[name] = value),
        },
      };
      new Function("document", DEMO_NOTICE_CLOSED_SCRIPT)(document);
      return attributes["data-demo-notice"];
    };
    expect(run(`a=1; ${DEMO_NOTICE_COOKIE}=closed`)).toBe("closed");
    expect(run("a=1")).toBeUndefined();
  });
});
