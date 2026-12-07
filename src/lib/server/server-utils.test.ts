import { describe, expect, it, vi } from "vitest";

import { hashIp, sha256 } from "./hashing";
import { escapeHtml, singleLine } from "./mailer";
import { createMemoryRateLimiter, secondsUntil } from "./rate-limit";
import { getClientIp, isAllowedOrigin, readJsonBody } from "./request";
import { createTurnstileVerifier } from "./turnstile";

describe("huellas", () => {
  it("son deterministas, hexadecimales y dependen del secreto", () => {
    expect(sha256("a")).toMatch(/^[0-9a-f]{64}$/);
    expect(hashIp("203.0.113.7", "s1")).toBe(hashIp("203.0.113.7", "s1"));
    expect(hashIp("203.0.113.7", "s1")).not.toBe(hashIp("203.0.113.7", "s2"));
  });
});

describe("límite de peticiones en memoria", () => {
  it("bloquea al superar el cupo y lo renueva al acabar la ventana", async () => {
    let now = 0;
    const limiter = createMemoryRateLimiter(
      { name: "t", requests: 2, windowSeconds: 60 },
      () => now,
    );
    expect((await limiter.limit("k")).success).toBe(true);
    expect((await limiter.limit("k")).success).toBe(true);
    expect((await limiter.limit("k")).success).toBe(false);
    expect((await limiter.limit("otra")).success).toBe(true);
    now = 60_000;
    expect((await limiter.limit("k")).success).toBe(true);
  });

  it("calcula los segundos de espera (mínimo 1)", () => {
    expect(secondsUntil(10_500, 0)).toBe(11);
    expect(secondsUntil(0, 5_000)).toBe(1);
  });
});

describe("utilidades de petición", () => {
  it("toma la primera IP de x-forwarded-for", () => {
    expect(getClientIp(new Headers({ "x-forwarded-for": "203.0.113.7, 10.0.0.1" }))).toBe(
      "203.0.113.7",
    );
    expect(getClientIp(new Headers({ "x-real-ip": "198.51.100.2" }))).toBe("198.51.100.2");
    expect(getClientIp(new Headers())).toBeNull();
  });

  it("solo acepta el origen propio (o ninguno)", () => {
    const site = "https://elvorea.example";
    const url = "https://elvorea.example/api/contact";
    expect(isAllowedOrigin(new Headers({ origin: site }), site, url)).toBe(true);
    expect(isAllowedOrigin(new Headers(), site, url)).toBe(true);
    expect(isAllowedOrigin(new Headers({ origin: "https://malicioso.example" }), site, url)).toBe(
      false,
    );
  });

  it("rechaza cuerpos demasiado grandes o que no son JSON", async () => {
    const request = (body: string) => new Request("http://x", { method: "POST", body });
    expect(await readJsonBody(request('{"a":1}'), 100)).toEqual({ a: 1 });
    expect(await readJsonBody(request("no es json"), 100)).toBeUndefined();
    expect(
      await readJsonBody(request(JSON.stringify({ a: "x".repeat(200) })), 100),
    ).toBeUndefined();
  });
});

describe("verificación de Turnstile", () => {
  it("acepta solo una respuesta correcta de Cloudflare", async () => {
    const ok = vi.fn(async () => Response.json({ success: true }));
    expect(await createTurnstileVerifier("secret", ok).verify("token", "203.0.113.7")).toBe(true);
    const body = (ok.mock.calls[0] as unknown as [string, RequestInit])[1].body as URLSearchParams;
    expect(body.get("remoteip")).toBe("203.0.113.7");

    const rejected = async () => Response.json({ success: false });
    expect(await createTurnstileVerifier("secret", rejected).verify("token", null)).toBe(false);
  });

  it("ante un fallo de red o una respuesta inesperada, no acepta", async () => {
    const failing = async () => {
      throw new Error("red");
    };
    expect(await createTurnstileVerifier("secret", failing).verify("t", null)).toBe(false);
    const weird = async () => new Response("<html>", { status: 200 });
    expect(await createTurnstileVerifier("secret", weird).verify("t", null)).toBe(false);
  });
});

describe("seguridad del correo", () => {
  it("escapa HTML y elimina saltos de línea del asunto", () => {
    expect(escapeHtml(`<script>"&'`)).toBe("&lt;script&gt;&quot;&amp;&#39;");
    expect(singleLine("Hola\r\nBcc: otro@x.es")).toBe("Hola Bcc: otro@x.es");
  });
});
