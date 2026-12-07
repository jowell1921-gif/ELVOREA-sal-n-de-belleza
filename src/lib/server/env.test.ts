import { describe, expect, it } from "vitest";

import { parseServerEnv } from "./env";

const base = {
  DATABASE_URL: "postgresql://user:pass@localhost:5434/elvorea_dev",
  IP_HASH_SECRET: "x".repeat(32),
  TURNSTILE_SECRET_KEY: "1x0000000000000000000000000000000AA",
};

const production = {
  ...base,
  VERCEL_ENV: "production",
  TURNSTILE_SECRET_KEY: "0x-real-secret",
  RESEND_API_KEY: "re_123",
  EMAIL_FROM: "ELVOREA <hola@example.com>",
  SALON_NOTIFICATION_EMAIL: "salon@example.com",
  UPSTASH_REDIS_REST_URL: "https://example.upstash.io",
  UPSTASH_REDIS_REST_TOKEN: "token",
  NEXT_PUBLIC_SUPABASE_URL: "https://abc.supabase.co",
  NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY: "sb_publishable_x",
};

describe("variables de entorno del servidor", () => {
  it("en desarrollo solo exige base de datos, secreto de huellas y Turnstile", () => {
    expect(parseServerEnv(base).RESEND_API_KEY).toBeUndefined();
  });

  it("trata los valores vacíos como ausentes y quita comillas pegadas por error", () => {
    const env = parseServerEnv({ ...base, RESEND_API_KEY: "  ", EMAIL_FROM: '"ELVOREA <a@b.es>"' });
    expect(env.RESEND_API_KEY).toBeUndefined();
    expect(env.EMAIL_FROM).toBe("ELVOREA <a@b.es>");
  });

  it("rechaza un secreto de huellas corto o una URL que no es de PostgreSQL", () => {
    expect(() => parseServerEnv({ ...base, IP_HASH_SECRET: "corto" })).toThrow(/IP_HASH_SECRET/);
    expect(() => parseServerEnv({ ...base, DATABASE_URL: "mysql://localhost/db" })).toThrow(
      /DATABASE_URL/,
    );
  });

  it("en producción exige todos los servicios externos", () => {
    expect(() => parseServerEnv(production)).not.toThrow();
    expect(() => parseServerEnv({ ...production, RESEND_API_KEY: "" })).toThrow(/RESEND_API_KEY/);
    expect(() => parseServerEnv({ ...production, UPSTASH_REDIS_REST_TOKEN: undefined })).toThrow(
      /UPSTASH_REDIS_REST_TOKEN/,
    );
  });

  it("en producción prohíbe el buzón de correo de pruebas", () => {
    expect(() =>
      parseServerEnv({ ...production, EMAIL_OUTBOX_DIR: "test-results/outbox" }),
    ).toThrow(/EMAIL_OUTBOX_DIR/);
  });

  it("en producción prohíbe la clave de prueba de Turnstile", () => {
    expect(() =>
      parseServerEnv({ ...production, TURNSTILE_SECRET_KEY: base.TURNSTILE_SECRET_KEY }),
    ).toThrow(/clave de prueba/);
  });
});
