import { beforeEach, describe, expect, it, vi } from "vitest";

import { PRIVACY_POLICY_VERSION } from "@/content/legal";
import { sha256 } from "@/lib/server/hashing";
import { createMemoryRateLimiter } from "@/lib/server/rate-limit";

import type { ContactRequestBody } from "./contact-api";
import { createContactHandler } from "./contact-http";
import type { ContactRepository, NewContactMessage } from "./contact-repository";
import { createContactService, DUPLICATE_WINDOW_MS } from "./contact-service";

const NOW = new Date("2026-12-06T10:00:00Z");
const clock = () => NOW.getTime();

const body: ContactRequestBody = {
  name: "Ana López",
  email: "Ana@Correo.es",
  phone: "",
  topic: "beauty-club",
  message: "¿Cómo funciona el Beauty Club?",
  privacy: true,
  website: "",
  turnstileToken: "valid",
};

function setup(
  overrides: {
    captchaOk?: boolean;
    failCreate?: boolean;
    failMail?: boolean;
    appChannel?: boolean;
  } = {},
) {
  const saved: NewContactMessage[] = [];
  const repository: ContactRepository = {
    existsRecentDuplicate: vi.fn(async (key: string, since: Date) =>
      saved.some((message) => message.dedupeKey === key && since.getTime() > 0),
    ),
    create: vi.fn(async (message: NewContactMessage) => {
      if (overrides.failCreate) throw new Error("BD caída");
      saved.push(message);
      return { id: `id-${saved.length}` };
    }),
    markNotified: vi.fn(async () => {}),
  };
  const mailer = {
    send: vi.fn(async () => {
      if (overrides.failMail) throw new Error("Resend");
    }),
  };
  const reportError = vi.fn();
  const service = createContactService({
    repository,
    mailer,
    notificationEmail: "salon@example.com",
    captcha: overrides.appChannel ? null : { verify: async () => overrides.captchaOk ?? true },
    ipRateLimiter: createMemoryRateLimiter({ name: "ip", requests: 5, windowSeconds: 600 }, clock),
    emailRateLimiter: createMemoryRateLimiter(
      { name: "mail", requests: 3, windowSeconds: 3600 },
      clock,
    ),
    hashIp: (ip) => sha256(`ip:${ip}`),
    hash: sha256,
    reportError,
    now: () => NOW,
  });
  return { service, saved, repository, mailer, reportError };
}

describe("servicio de contacto", () => {
  let ctx: ReturnType<typeof setup>;
  beforeEach(() => {
    ctx = setup();
  });

  it("guarda el mensaje con su consentimiento y avisa al salón", async () => {
    const result = await ctx.service.submit({ body, ip: "203.0.113.7" });
    expect(result.status).toBe("success");
    expect(ctx.saved[0]).toMatchObject({
      email: "ana@correo.es",
      topic: "beauty-club",
      consent: { policyVersion: PRIVACY_POLICY_VERSION, ipHash: sha256("ip:203.0.113.7") },
    });
    expect(ctx.saved[0]).not.toHaveProperty("phone");
    expect(ctx.mailer.send).toHaveBeenCalledWith(
      expect.objectContaining({ to: "salon@example.com", replyTo: "ana@correo.es" }),
    );
    expect(ctx.repository.markNotified).toHaveBeenCalledWith("id-1", expect.any(Date));
  });

  it("rechaza datos inválidos o sin aceptar la privacidad", async () => {
    expect((await ctx.service.submit({ body: { ...body, privacy: false }, ip: null })).status).toBe(
      "invalid",
    );
    expect((await ctx.service.submit({ body: "texto", ip: null })).status).toBe("invalid");
    expect(ctx.saved).toHaveLength(0);
  });

  it("descarta en silencio a los bots que rellenan el campo trampa", async () => {
    const result = await ctx.service.submit({ body: { ...body, website: "spam" }, ip: null });
    expect(result.status).toBe("success");
    expect(ctx.saved).toHaveLength(0);
  });

  it("no guarda nada si la verificación anti-bots falla", async () => {
    const { service, saved } = setup({ captchaOk: false });
    expect((await service.submit({ body, ip: null })).status).toBe("verificationFailed");
    expect(saved).toHaveLength(0);
  });

  it("en la web exige el token anti-bots; la app nativa no lo necesita (D1)", async () => {
    const withoutToken = { ...body, turnstileToken: undefined };
    expect((await ctx.service.submit({ body: withoutToken, ip: null })).status).toBe("invalid");
    const app = setup({ appChannel: true });
    expect((await app.service.submit({ body: withoutToken, ip: null })).status).toBe("success");
    expect(app.saved).toHaveLength(1);
  });

  it("limita los envíos por correo e indica cuándo reintentar", async () => {
    const statuses = [];
    for (let i = 0; i < 4; i += 1) {
      const result = await ctx.service.submit({
        body: { ...body, message: `Mensaje distinto número ${i}` },
        ip: `203.0.113.${i}`,
      });
      statuses.push(result);
    }
    expect(statuses.slice(0, 3).every((result) => result.status === "success")).toBe(true);
    expect(statuses[3]).toEqual({ status: "rateLimited", retryAfter: 3600 });
  });

  it("no duplica un envío idéntico reciente", async () => {
    await ctx.service.submit({ body, ip: "203.0.113.7" });
    await ctx.service.submit({ body, ip: "203.0.113.8" });
    expect(ctx.saved).toHaveLength(1);
    expect(ctx.repository.existsRecentDuplicate).toHaveBeenLastCalledWith(
      expect.any(String),
      new Date(NOW.getTime() - DUPLICATE_WINDOW_MS),
    );
  });

  it("si la base de datos falla, responde error y lo registra sin datos personales", async () => {
    const { service, reportError } = setup({ failCreate: true });
    expect((await service.submit({ body, ip: null })).status).toBe("error");
    expect(reportError).toHaveBeenCalledWith(expect.any(Error), { step: "contact.create" });
  });

  it("si el aviso por correo falla, el mensaje queda guardado y se responde éxito", async () => {
    const { service, saved, reportError, repository } = setup({ failMail: true });
    expect((await service.submit({ body, ip: null })).status).toBe("success");
    expect(saved).toHaveLength(1);
    expect(repository.markNotified).not.toHaveBeenCalled();
    expect(reportError).toHaveBeenCalledWith(expect.any(Error), {
      step: "contact.notify",
      messageId: "id-1",
    });
  });
});

describe("POST /api/contact", () => {
  const handler = (service = setup().service) =>
    createContactHandler({
      getService: () => service,
      siteUrl: "https://elvorea.example",
      reportError: vi.fn(),
    });

  const post = (init: { body: string; origin?: string; type?: string }) =>
    handler()(
      new Request("https://elvorea.example/api/contact", {
        method: "POST",
        headers: {
          "content-type": init.type ?? "application/json",
          ...(init.origin ? { origin: init.origin } : {}),
        },
        body: init.body,
      }),
    );

  it("responde 201 sin caché y sin detalles internos", async () => {
    const response = await post({ body: JSON.stringify(body), origin: "https://elvorea.example" });
    expect(response.status).toBe(201);
    expect(response.headers.get("cache-control")).toBe("no-store");
    expect(await response.json()).toEqual({ status: "success" });
  });

  it("rechaza otros orígenes, otros tipos de contenido y JSON inválido", async () => {
    expect(
      (await post({ body: JSON.stringify(body), origin: "https://otra.example" })).status,
    ).toBe(403);
    expect((await post({ body: "a=1", type: "application/x-www-form-urlencoded" })).status).toBe(
      400,
    );
    expect((await post({ body: "{roto" })).status).toBe(400);
  });

  it("devuelve 429 con Retry-After al superar el límite", async () => {
    const { service } = setup();
    const send = handler(service);
    let response = new Response();
    for (let i = 0; i < 4; i += 1) {
      response = await send(
        new Request("https://elvorea.example/api/contact", {
          method: "POST",
          headers: { "content-type": "application/json" },
          body: JSON.stringify({ ...body, message: `Mensaje diferente ${i}` }),
        }),
      );
    }
    expect(response.status).toBe(429);
    expect(response.headers.get("retry-after")).toBe("3600");
  });
});
