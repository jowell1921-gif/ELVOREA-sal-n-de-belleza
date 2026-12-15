import type { ErrorEvent } from "@sentry/nextjs";
import { describe, expect, it } from "vitest";

import { scrubEvent, sentryBaseOptions, stripQuery } from "./sentry-options";

describe("Sentry sin datos personales", () => {
  it("quita los parámetros de las URL", () => {
    expect(stripQuery("https://elvorea.es/reservar?servicio=balayage&email=a@b.es")).toBe(
      "https://elvorea.es/reservar",
    );
    expect(stripQuery("/mi-cuenta#citas")).toBe("/mi-cuenta");
    expect(stripQuery("/servicios")).toBe("/servicios");
  });

  it("elimina cuerpo, cookies, cabeceras y usuario, y limpia las migas", () => {
    const event = {
      type: undefined,
      request: {
        url: "https://elvorea.es/api/contact?x=1",
        data: { email: "persona@correo.es" },
        cookies: { elvorea_session: "secreto" },
        headers: { cookie: "secreto" },
        query_string: "x=1",
      },
      user: { email: "persona@correo.es" },
      transaction: "/reservar?servicio=corte",
      breadcrumbs: [{ data: { from: "/a?b=1", to: "/mi-cuenta?c=2", url: "/api?d=3" } }],
    } as unknown as ErrorEvent;
    const scrubbed = scrubEvent(event);
    expect(scrubbed.request).toEqual({ url: "https://elvorea.es/api/contact" });
    expect(scrubbed.user).toBeUndefined();
    expect(scrubbed.transaction).toBe("/reservar");
    expect(scrubbed.breadcrumbs?.[0]?.data).toEqual({ from: "/a", to: "/mi-cuenta", url: "/api" });
  });

  it("sin DSN, Sentry queda apagado", () => {
    expect(sentryBaseOptions(undefined).enabled).toBe(false);
    expect(sentryBaseOptions("https://clave@o1.ingest.sentry.io/1").enabled).toBe(true);
    expect(sentryBaseOptions(undefined).sendDefaultPii).toBe(false);
  });
});
