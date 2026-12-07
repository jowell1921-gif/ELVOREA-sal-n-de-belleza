import { afterAll, beforeEach, describe, expect, it, vi } from "vitest";

import { createPrismaClient } from "@/lib/server/db";
import { hashIp, sha256 } from "@/lib/server/hashing";
import { createMemoryRateLimiter } from "@/lib/server/rate-limit";
import { createMessageAdminRepository } from "@/modules/admin/messages/message-admin-repository";
import { createContactHandler } from "@/modules/contact/contact-http";
import { createPrismaContactRepository } from "@/modules/contact/contact-repository";
import { createContactService } from "@/modules/contact/contact-service";

import { getTestDatabaseUrl } from "./test-database";

const prisma = createPrismaClient(getTestDatabaseUrl(), 2);
const repository = createPrismaContactRepository(prisma);
const admin = createMessageAdminRepository(prisma);

beforeEach(async () => {
  await prisma.$executeRawUnsafe(
    'TRUNCATE "consent_records", "contact_messages", "admin_users" CASCADE',
  );
});

afterAll(async () => {
  await prisma.$disconnect();
});

const message = (overrides: { email?: string; key?: string; message?: string } = {}) => ({
  name: "Ana López",
  email: overrides.email ?? "ana@correo.es",
  topic: "beauty-club" as const,
  message: overrides.message ?? "¿Cómo funciona el Beauty Club?",
  dedupeKey: sha256(overrides.key ?? "ana"),
  consent: { policyVersion: "test-v1", ipHash: hashIp("203.0.113.7", "s".repeat(32)) },
});

describe("repositorio de mensajes (PostgreSQL)", () => {
  it("guarda el mensaje y su consentimiento en una transacción", async () => {
    const { id } = await repository.create(message());
    const stored = await prisma.contactMessage.findUniqueOrThrow({
      where: { id },
      include: { consents: true },
    });
    expect(stored).toMatchObject({ topic: "beauty_club", status: "NEW", phone: null });
    expect(stored.consents[0]).toMatchObject({
      purpose: "CONTACT_REQUEST",
      policyVersion: "test-v1",
    });
  });

  it("detecta duplicados solo dentro de la ventana", async () => {
    await repository.create(message());
    const key = sha256("ana");
    expect(await repository.existsRecentDuplicate(key, new Date(Date.now() - 60_000))).toBe(true);
    expect(await repository.existsRecentDuplicate(key, new Date(Date.now() + 60_000))).toBe(false);
  });

  it("la base de datos rechaza huellas con formato incorrecto", async () => {
    await expect(
      repository.create({ ...message(), dedupeKey: "no-es-una-huella".padEnd(64, "z") }),
    ).rejects.toThrow();
  });
});

describe("bandeja del panel (PostgreSQL)", () => {
  it("filtra por estado, busca sin distinguir mayúsculas y cuenta por estado", async () => {
    const first = await repository.create(message());
    await repository.create(
      message({ email: "luis@correo.es", key: "luis", message: "Quiero cambiar mi cita" }),
    );
    await prisma.adminUser.create({
      data: { id: "6f1c2b9e-0d3a-4f5b-9c1e-2a7b8c9d0e1f", email: "dueña@salon.es", role: "OWNER" },
    });
    await admin.markReadIfNew(first.id, "6f1c2b9e-0d3a-4f5b-9c1e-2a7b8c9d0e1f");

    expect((await admin.list({ page: 1 })).total).toBe(2);
    expect((await admin.list({ status: "NEW", page: 1 })).items).toHaveLength(1);
    expect((await admin.list({ search: "CITA", page: 1 })).items[0]?.email).toBe("luis@correo.es");
    expect(await admin.countByStatus()).toEqual({ NEW: 1, READ: 1, ANSWERED: 0, ARCHIVED: 0 });
    expect((await admin.get(first.id))?.updatedBy?.email).toBe("dueña@salon.es");
  });

  it("al borrar un mensaje se borra también su consentimiento (supresión RGPD)", async () => {
    const { id } = await repository.create(message());
    expect(await admin.delete(id)).toBe(true);
    expect(await prisma.consentRecord.count()).toBe(0);
    expect(await admin.delete(id)).toBe(false);
  });
});

describe("POST /api/contact de extremo a extremo con base de datos", () => {
  const handler = createContactHandler({
    getService: () =>
      createContactService({
        repository,
        mailer: { send: vi.fn(async () => {}) },
        notificationEmail: "salon@example.com",
        captcha: { verify: async (token) => token === "valid-token" },
        ipRateLimiter: createMemoryRateLimiter({ name: "ip", requests: 5, windowSeconds: 600 }),
        emailRateLimiter: createMemoryRateLimiter({
          name: "mail",
          requests: 3,
          windowSeconds: 3600,
        }),
        hashIp: (ip) => hashIp(ip, "s".repeat(32)),
        hash: sha256,
        reportError: vi.fn(),
      }),
    siteUrl: "http://localhost:3000",
    reportError: vi.fn(),
  });

  const body = {
    name: "Ana López",
    email: "ana@correo.es",
    phone: "+34 600 000 000",
    topic: "citas",
    message: "Necesito cambiar la hora de mi cita del viernes.",
    privacy: true,
    website: "",
    turnstileToken: "valid-token",
  };

  const post = (payload: unknown) =>
    handler(
      new Request("http://localhost:3000/api/contact", {
        method: "POST",
        headers: {
          "content-type": "application/json",
          origin: "http://localhost:3000",
          "x-forwarded-for": "203.0.113.7",
        },
        body: JSON.stringify(payload),
      }),
    );

  it("guarda el mensaje completo, marca el aviso y responde 201", async () => {
    expect((await post(body)).status).toBe(201);
    const stored = await prisma.contactMessage.findFirstOrThrow({ include: { consents: true } });
    expect(stored).toMatchObject({ phone: "+34 600 000 000", topic: "citas" });
    expect(stored.notifiedAt).not.toBeNull();
    expect(stored.consents[0]?.ipHash).toMatch(/^[0-9a-f]{64}$/);
  });

  it("no guarda nada si la verificación anti-bots falla", async () => {
    expect((await post({ ...body, turnstileToken: "bad" })).status).toBe(403);
    expect(await prisma.contactMessage.count()).toBe(0);
  });
});
