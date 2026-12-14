import { beforeEach, describe, expect, it, vi } from "vitest";

import { hashIp, sha256 } from "@/lib/server/hashing";
import { createMemoryRateLimiter } from "@/lib/server/rate-limit";

import { createCustomerAuthHandlers } from "./customer-auth-http";
import type { CustomerAuthRepository, StoredLoginCode } from "./customer-auth-repository";
import { createCustomerAuthService, MAX_CODE_ATTEMPTS } from "./customer-auth-service";
import { CUSTOMER_SESSION_COOKIE, readSessionToken } from "./session-cookie";

const SECRET = "s".repeat(32);

/** Repositorio en memoria con el mismo comportamiento que el de PostgreSQL. */
function memoryRepository() {
  const codes: (StoredLoginCode & { email: string; consumedAt: Date | null; createdAt: Date })[] =
    [];
  const sessions = new Map<string, { email: string; expiresAt: Date }>();
  let clock = new Date("2026-12-07T10:00:00Z");
  const repository: CustomerAuthRepository = {
    async lastCodeCreatedAt(email) {
      return codes.filter((code) => code.email === email).at(-1)?.createdAt ?? null;
    },
    async replaceCode({ email, codeHash, expiresAt }) {
      for (const code of codes)
        if (code.email === email && !code.consumedAt) code.consumedAt = clock;
      codes.push({
        id: `c${codes.length}`,
        email,
        codeHash,
        expiresAt,
        attempts: 0,
        consumedAt: null,
        createdAt: clock,
      });
    },
    async findActiveCode(email, now) {
      const found = codes
        .filter((code) => code.email === email && !code.consumedAt && code.expiresAt > now)
        .at(-1);
      // Copia, como una fila leída de la base de datos.
      return found ? { ...found } : null;
    },
    async incrementAttempts(id) {
      const code = codes.find((entry) => entry.id === id);
      if (code) code.attempts += 1;
    },
    async consumeCode(id, now) {
      const code = codes.find((entry) => entry.id === id);
      if (!code || code.consumedAt) return false;
      code.consumedAt = now;
      return true;
    },
    async createSession({ email, tokenHash, expiresAt }) {
      sessions.set(tokenHash, { email, expiresAt });
    },
    async findSession(tokenHash, now) {
      const session = sessions.get(tokenHash);
      return session && session.expiresAt > now ? { id: tokenHash, email: session.email } : null;
    },
    async deleteSession(tokenHash) {
      sessions.delete(tokenHash);
    },
    async findCustomerProfile(email) {
      return email === "ana@correo.es"
        ? { firstName: "Ana", lastName: "López", phone: "600000000" }
        : null;
    },
  };
  return {
    repository,
    codes,
    sessions,
    advance: (seconds: number) => (clock = new Date(clock.getTime() + seconds * 1000)),
    now: () => clock,
  };
}

function setup(options: { captchaOk?: boolean; failMail?: boolean; appChannel?: boolean } = {}) {
  const store = memoryRepository();
  const sent: { to: string; subject: string; text: string }[] = [];
  let nextCode = "123456";
  const reportError = vi.fn();
  const service = createCustomerAuthService({
    repository: store.repository,
    mailer: {
      send: async (email) => {
        if (options.failMail) throw new Error("Resend");
        sent.push(email);
      },
    },
    captcha: options.appChannel ? null : { verify: async () => options.captchaOk ?? true },
    codeIpRateLimiter: createMemoryRateLimiter(
      { name: "a", requests: 10, windowSeconds: 600 },
      () => store.now().getTime(),
    ),
    codeEmailRateLimiter: createMemoryRateLimiter(
      { name: "b", requests: 5, windowSeconds: 3600 },
      () => store.now().getTime(),
    ),
    verifyIpRateLimiter: createMemoryRateLimiter(
      { name: "c", requests: 30, windowSeconds: 600 },
      () => store.now().getTime(),
    ),
    hmac: (value) => hashIp(value, SECRET),
    sha256,
    hashIp: (ip) => hashIp(ip, SECRET),
    randomCode: () => nextCode,
    randomToken: () => `token-${store.sessions.size + 1}`,
    reportError,
    now: store.now,
  });
  return { service, store, sent, reportError, setNextCode: (code: string) => (nextCode = code) };
}

const ask = (email = " Ana@Correo.ES ") => ({ email, turnstileToken: "ok" });

describe("pedir un código de acceso", () => {
  let ctx: ReturnType<typeof setup>;
  beforeEach(() => {
    ctx = setup();
  });

  it("envía el código por correo y guarda solo su huella", async () => {
    expect((await ctx.service.requestCode({ body: ask(), ip: "203.0.113.7" })).status).toBe("sent");
    expect(ctx.sent[0]).toMatchObject({ to: "ana@correo.es" });
    expect(ctx.sent[0]?.text).toContain("123456");
    expect(ctx.store.codes[0]?.codeHash).toMatch(/^[0-9a-f]{64}$/);
    expect(JSON.stringify(ctx.store.codes)).not.toContain("123456");
  });

  it("obliga a esperar un minuto entre códigos del mismo correo", async () => {
    await ctx.service.requestCode({ body: ask(), ip: null });
    expect(await ctx.service.requestCode({ body: ask(), ip: null })).toEqual({
      status: "rateLimited",
      retryAfter: 60,
    });
    ctx.store.advance(61);
    expect((await ctx.service.requestCode({ body: ask(), ip: null })).status).toBe("sent");
  });

  it("no envía nada sin verificación anti-bots ni a los bots del campo trampa", async () => {
    const failing = setup({ captchaOk: false });
    expect((await failing.service.requestCode({ body: ask(), ip: null })).status).toBe(
      "verificationFailed",
    );
    expect(
      (await ctx.service.requestCode({ body: { ...ask(), website: "x" }, ip: null })).status,
    ).toBe("sent");
    expect(failing.sent).toHaveLength(0);
    expect(ctx.sent).toHaveLength(0);
  });

  it("en la web exige el token anti-bots; la app nativa no lo necesita (D1)", async () => {
    expect(
      (await ctx.service.requestCode({ body: { email: "ana@correo.es" }, ip: null })).status,
    ).toBe("invalid");
    const app = setup({ appChannel: true });
    expect(
      (await app.service.requestCode({ body: { email: "ana@correo.es" }, ip: null })).status,
    ).toBe("sent");
    expect(app.sent).toHaveLength(1);
  });

  it("si el correo no sale, avisa del error sin datos personales en el registro", async () => {
    const failing = setup({ failMail: true });
    expect((await failing.service.requestCode({ body: ask(), ip: null })).status).toBe("error");
    expect(failing.reportError).toHaveBeenCalledWith(expect.any(Error), {
      step: "customerAuth.requestCode",
    });
  });
});

describe("verificar el código", () => {
  let ctx: ReturnType<typeof setup>;
  beforeEach(async () => {
    ctx = setup();
    await ctx.service.requestCode({ body: ask(), ip: null });
  });

  const verify = (code: string, email = "ana@correo.es") =>
    ctx.service.verifyCode({ body: { email, code }, ip: "203.0.113.7" });

  it("con el código correcto abre una sesión y el código deja de valer", async () => {
    const result = await verify("123 456");
    expect(result.status).toBe("verified");
    expect(await ctx.service.getSessionEmail(result.session?.token)).toBe("ana@correo.es");
    expect((await verify("123456")).status).toBe("expired");
  });

  it("tras 5 fallos el código se anula aunque después se acierte", async () => {
    for (let i = 1; i < MAX_CODE_ATTEMPTS; i += 1)
      expect((await verify("000000")).status).toBe("wrongCode");
    expect((await verify("000000")).status).toBe("expired");
    expect((await verify("123456")).status).toBe("expired");
  });

  it("caduca a los 10 minutos y pedir otro anula el anterior", async () => {
    ctx.store.advance(61);
    ctx.setNextCode("654321");
    await ctx.service.requestCode({ body: ask(), ip: null });
    expect((await verify("123456")).status).toBe("wrongCode");
    ctx.store.advance(10 * 60 + 1);
    expect((await verify("654321")).status).toBe("expired");
  });

  it("un código no sirve para otro correo", async () => {
    expect((await verify("123456", "otra@correo.es")).status).toBe("expired");
  });

  it("describe la sesión con los datos de la ficha y la cierra", async () => {
    const { session } = await verify("123456");
    expect(await ctx.service.describeSession(session?.token)).toEqual({
      authenticated: true,
      email: "ana@correo.es",
      profile: { firstName: "Ana", lastName: "López", phone: "600000000" },
    });
    await ctx.service.signOut(session?.token);
    expect(await ctx.service.describeSession(session?.token)).toEqual({ authenticated: false });
  });
});

describe("rutas HTTP del acceso", () => {
  const site = "https://elvorea.example";

  it("al verificar, deja la cookie HttpOnly, Secure y SameSite=Lax", async () => {
    const { service } = setup();
    await service.requestCode({ body: ask(), ip: null });
    const handlers = createCustomerAuthHandlers({
      getService: () => service,
      siteUrl: site,
      reportError: vi.fn(),
    });
    const response = await handlers.verifyCode(
      new Request(`${site}/api/customer/verify`, {
        method: "POST",
        headers: { origin: site, "content-type": "application/json" },
        body: JSON.stringify({ email: "ana@correo.es", code: "123456" }),
      }),
    );
    expect(response.status).toBe(200);
    const cookie = response.headers.get("set-cookie") ?? "";
    expect(cookie).toMatch(new RegExp(`^${CUSTOMER_SESSION_COOKIE}=token-1;`));
    expect(cookie).toContain("HttpOnly");
    expect(cookie).toContain("Secure");
    expect(cookie).toContain("SameSite=Lax");
  });

  it("rechaza verificar desde otra web o sin cabecera Origin (CSRF)", async () => {
    const { service } = setup();
    const handlers = createCustomerAuthHandlers({
      getService: () => service,
      siteUrl: site,
      reportError: vi.fn(),
    });
    const post = (headers: Record<string, string>) =>
      handlers.verifyCode(
        new Request(`${site}/api/customer/verify`, {
          method: "POST",
          headers: { "content-type": "application/json", ...headers },
          body: JSON.stringify({ email: "ana@correo.es", code: "123456" }),
        }),
      );
    expect((await post({ origin: "https://malicioso.example" })).status).toBe(400);
    expect((await post({})).status).toBe(400);
  });

  it("lee el token de la cookie entre otras cookies", () => {
    const headers = new Headers({ cookie: `a=1; ${CUSTOMER_SESSION_COOKIE}=abc=; b=2` });
    expect(readSessionToken(headers)).toBe("abc=");
    expect(readSessionToken(new Headers())).toBeUndefined();
  });
});
