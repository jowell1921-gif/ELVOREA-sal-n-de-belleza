import { randomInt, randomUUID } from "node:crypto";
import { writeFileSync } from "node:fs";
import { join } from "node:path";

import { expect, test } from "@playwright/test";

import { createApiClient, type Exchange } from "./api-client";
import { waitForLoginCode } from "./outbox";

/**
 * Prueba de consumidor de la API v1 (E-020): el recorrido de la app móvil contra el servidor real
 * compilado, validando cada petición y respuesta con el contrato publicado. No depende del tamaño de
 * pantalla, así que se ejecuta solo en un proyecto. Con WRITE_API_EXAMPLES=1 reescribe
 * `docs/flutter/ejemplos.md` con las respuestas reales (datos personales enmascarados).
 */
test.beforeEach(() => {
  test.skip(test.info().project.name !== "desktop", "La API no depende del tamaño de pantalla");
});

const randomIp = () => `198.51.100.${randomInt(1, 255)}`;

test("recorrido de la app: catálogo, acceso, reserva, cuenta, club, contacto y cierre", async ({
  request,
}) => {
  test.setTimeout(90_000);
  const api = createApiClient(request, randomIp());
  const email = `app-${Date.now()}@correo.es`;

  // ── Público ──
  const salon = await api.call("getSalon");
  expect(salon.status).toBe(200);
  expect(salon.body.isDemo).toBe(true);
  expect(salon.headers["cache-control"]).toContain("public");

  const services = await api.call("listServices");
  const service = services.body.categories[0].services[0];
  expect(service.priceCents).toBeGreaterThan(0);
  expect((await api.call("listProfessionals")).body.professionals.length).toBeGreaterThan(0);
  const gallery = await api.call("getGallery");
  expect(gallery.body.items.length).toBeGreaterThan(0);
  expect(gallery.body.items[0].image.url).toMatch(/^http:\/\/localhost:3200\/_next|^http/);
  expect(
    (await api.call("getClubProgram")).body.tiers.map((t: { code: string }) => t.code),
  ).toEqual(["ESSENTIAL", "PREMIUM", "VIP"]);

  // ── Beauty Challenge (sin registro) ──
  const challenge = await api.call("getChallenge");
  expect(challenge.body.questions).toHaveLength(6);
  expect(challenge.body.profiles[0].shareUrl).toContain("/beauty-challenge/");
  const answers = Object.fromEntries(
    challenge.body.questions.map((q: { id: string; options: { id: string }[] }) => [
      q.id,
      q.options[0]!.id,
    ]),
  );
  const result = await api.call("getChallengeResult", { body: { answers } });
  expect(result.status).toBe(200);
  expect(challenge.body.profiles.map((p: { slug: string }) => p.slug)).toContain(
    result.body.profile,
  );
  expect(result.body.reasons.length).toBeGreaterThan(0);
  const incomplete = await api.call("getChallengeResult", { body: { answers: {} } });
  expect(incomplete.status).toBe(422);
  expect(incomplete.body.error.code).toBe("VALIDATION_FAILED");

  // ── Beauty Advisor (sin clave en pruebas: modo básico) ──
  const advisor = await api.call("getAdvisor");
  expect(advisor.body.aiAvailable).toBe(false);
  expect(advisor.body.suggestions.length).toBeGreaterThan(0);
  const reply = await api.call("askAdvisor", {
    body: { messages: [{ role: "user", text: "¿Cuánto cuesta el balayage?" }] },
  });
  expect(reply.status).toBe(200);
  expect(reply.body.mode).toBe("fallback");
  expect(reply.body.reply).toContain("Balayage");
  expect(reply.body.links[0].href).toBe("/reservar?servicio=balayage");
  const lastNotUser = await api.call("askAdvisor", {
    body: { messages: [{ role: "assistant", text: "Hola" }] },
  });
  expect([lastNotUser.status, lastNotUser.body.error.code]).toEqual([422, "VALIDATION_FAILED"]);

  // ── Errores de autenticación ──
  const noToken = await api.call("getMe");
  expect([noToken.status, noToken.body.error.code]).toEqual([401, "UNAUTHENTICATED"]);
  const badToken = await api.call("getMe", { token: "no-existe" });
  expect([badToken.status, badToken.body.error.code]).toEqual([401, "SESSION_EXPIRED"]);
  expect(badToken.body.error.requestId).toBe(badToken.headers["x-request-id"]);

  // ── Acceso con código (sin captcha en la app) ──
  expect((await api.call("requestLoginCode", { body: { email } })).status).toBe(202);
  const tooSoon = await api.call("requestLoginCode", { body: { email } });
  expect([tooSoon.status, tooSoon.body.error.code]).toEqual([429, "RATE_LIMITED"]);
  expect(Number(tooSoon.headers["retry-after"])).toBeGreaterThan(0);
  const code = await waitForLoginCode(email);
  const wrong = await api.call("verifyLoginCode", {
    body: { email, code: code === "000000" ? "111111" : "000000" },
  });
  expect(wrong.body.error.code).toBe("WRONG_CODE");
  const session = await api.call("verifyLoginCode", { body: { email, code } });
  expect(session.status).toBe(200);
  const token: string = session.body.token;

  // Sin ficha todavía: la cuenta existe pero vacía.
  const empty = await api.call("getMe", { token });
  expect(empty.body.profile).toBeNull();
  const tooEarly = await api.call("joinClub", { token, body: { acceptTerms: true } });
  expect([tooEarly.status, tooEarly.body.error.code]).toEqual([409, "NO_CUSTOMER_PROFILE"]);

  // ── Reserva ──
  const invalidQuery = await api.call("getAvailability", {
    query: { service: service.slug, from: "ayer", days: 7 },
  });
  expect(invalidQuery.body.error.code).toBe("VALIDATION_FAILED");
  const from = new Date(Date.now() + 20 * 86_400_000).toISOString().slice(0, 10);
  const availability = await api.call("getAvailability", {
    query: { service: service.slug, from, days: 14 },
  });
  const [date, times] = Object.entries(availability.body.days as Record<string, string[]>)
    .filter(([, list]) => list.length > 0)
    .at(-1)!;
  const booking = {
    firstName: "Lucía",
    lastName: "Martín",
    phone: "600111222",
    privacy: true,
    serviceSlug: service.slug,
    professionalSlug: null,
    date,
    time: times.at(-1)!,
  };
  const noKey = await api.call("createBooking", { token, body: booking });
  expect(noKey.body.error.code).toBe("IDEMPOTENCY_KEY_REQUIRED");
  const idempotencyKey = randomUUID();
  const created = await api.call("createBooking", {
    token,
    body: booking,
    headers: { "Idempotency-Key": idempotencyKey },
  });
  expect(created.status).toBe(201);
  const retried = await api.call("createBooking", {
    token,
    body: booking,
    headers: { "Idempotency-Key": idempotencyKey },
  });
  expect(retried.body.booking.reference).toBe(created.body.booking.reference);

  // ── Mi cuenta ──
  const me = await api.call("getMe", { token });
  expect(me.body.profile.firstName).toBe("Lucía");
  expect(me.body.upcoming).toHaveLength(1);
  expect(me.body.upcoming[0]).toMatchObject({ status: "PENDING", cancellable: true });

  const invalidProfile = await api.call("updateMe", {
    token,
    body: { firstName: "L", lastName: "Martín", phone: "600111222" },
    skipRequestValidation: true,
  });
  expect(invalidProfile.body.error.code).toBe("VALIDATION_FAILED");
  expect(invalidProfile.body.error.details.issues[0].path).toBe("firstName");
  const updated = await api.call("updateMe", {
    token,
    body: {
      firstName: "Lucía",
      lastName: "Martín Gil",
      phone: "600333444",
      birthDate: "1994-05-12",
    },
  });
  expect(updated.body.profile).toMatchObject({ lastName: "Martín Gil", birthDate: "1994-05-12" });

  const joined = await api.call("joinClub", { token, body: { acceptTerms: true } });
  expect(joined.body.club).toMatchObject({ member: true, visitsInWindow: 0 });
  expect((await api.call("leaveClub", { token })).body.club.member).toBe(false);

  const appointmentId: string = me.body.upcoming[0].id;
  const cancelled = await api.call("cancelAppointment", { token, path: { id: appointmentId } });
  expect(cancelled.body.appointment.status).toBe("CANCELLED");
  const again = await api.call("cancelAppointment", { token, path: { id: appointmentId } });
  expect(again.body.error.code).toBe("APPOINTMENT_NOT_ACTIVE");
  const foreign = await api.call("cancelAppointment", { token, path: { id: randomUUID() } });
  expect(foreign.body.error.code).toBe("APPOINTMENT_NOT_FOUND");

  // ── Contacto ──
  const contact = await api.call("sendContactMessage", {
    body: {
      name: "Lucía Martín",
      email,
      phone: "",
      topic: "beauty-club",
      message: "¿Cuántas visitas hacen falta para el nivel Premium?",
      privacy: true,
    },
  });
  expect(contact.status).toBe(202);

  // ── Cierre de sesión y supresión de la cuenta ──
  const otherEmail = `app-salida-${Date.now()}@correo.es`;
  await api.call("requestLoginCode", { body: { email: otherEmail } });
  const other = await api.call("verifyLoginCode", {
    body: { email: otherEmail, code: await waitForLoginCode(otherEmail) },
  });
  expect((await api.call("signOut", { token: other.body.token })).status).toBe(204);
  expect((await api.call("getMe", { token: other.body.token })).body.error.code).toBe(
    "SESSION_EXPIRED",
  );

  expect((await api.call("deleteMe", { token })).status).toBe(204);
  expect((await api.call("getMe", { token })).body.error.code).toBe("SESSION_EXPIRED");

  // Todas las operaciones del contrato se han ejercitado al menos una vez.
  const used = new Set(api.exchanges.map((exchange) => exchange.operationId));
  expect(api.operationIds.filter((id) => !used.has(id))).toEqual([]);

  if (process.env.WRITE_API_EXAMPLES === "1") writeExamples(api.exchanges, [email, otherEmail]);
});

test("errores del transporte: ruta desconocida, JSON inválido y método no permitido", async ({
  request,
}) => {
  const unknown = await request.get("/api/v1/no-existe");
  expect(unknown.status()).toBe(404);
  expect((await unknown.json()).error.code).toBe("NOT_FOUND");

  const badJson = await request.post("/api/v1/auth/code", {
    headers: { "Content-Type": "application/json", "X-Forwarded-For": randomIp() },
    data: Buffer.from("{no es json"),
  });
  expect(badJson.status()).toBe(400);
  expect((await badJson.json()).error.code).toBe("INVALID_JSON");

  const notJson = await request.post("/api/v1/contact", {
    headers: { "Content-Type": "text/plain", "X-Forwarded-For": randomIp() },
    data: Buffer.from("hola"),
  });
  expect((await notJson.json()).error.code).toBe("INVALID_JSON");

  expect((await request.put("/api/v1/me")).status()).toBe(405);
});

// ─── Ejemplos para la guía de Flutter ─────────────────────────────────────────────────────────

/** Sustituye tokens, correos, identificadores y referencias por marcadores legibles. */
function mask(value: unknown, emails: string[]): unknown {
  let text = JSON.stringify(value);
  if (text === undefined) return undefined;
  emails.forEach((email, index) => {
    text = text.replaceAll(email, index === 0 ? "lucia@correo.es" : "otra@correo.es");
  });
  text = text
    .replace(/"token":"[^"]+"/g, '"token":"<token>"')
    .replace(/"requestId":"[^"]+"/g, '"requestId":"<request-id>"')
    .replace(/[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}/g, "<uuid>")
    .replace(/"code":"\d{6}"/g, '"code":"123456"');
  return JSON.parse(text) as unknown;
}

function writeExamples(exchanges: Exchange[], emails: string[]) {
  const seen = new Set<string>();
  const sections = exchanges
    .filter((exchange) => {
      const key = `${exchange.operationId}:${exchange.status}`;
      if (seen.has(key)) return false;
      seen.add(key);
      return true;
    })
    .map((exchange) => {
      const url = String(mask(exchange.url, emails));
      const lines = [
        `## ${exchange.operationId} → ${exchange.status}`,
        "",
        "```http",
        `${exchange.method} ${url}${exchange.authenticated ? "\nAuthorization: Bearer <token>" : ""}`,
        "```",
      ];
      if (exchange.requestBody !== undefined) {
        lines.push(
          "",
          "```json",
          JSON.stringify(mask(exchange.requestBody, emails), null, 2),
          "```",
        );
      }
      if (exchange.responseBody !== null) {
        const body = JSON.stringify(mask(exchange.responseBody, emails), null, 2);
        const lines2 = body.split("\n");
        const short = lines2.length > 60 ? [...lines2.slice(0, 60), "  …"].join("\n") : body;
        lines.push("", "Respuesta:", "", "```json", short, "```");
      }
      return lines.join("\n");
    });
  const content = [
    "# Ejemplos reales de la API v1",
    "",
    "> Generado por la prueba de consumidor (`WRITE_API_EXAMPLES=1 npx playwright test api-v1 --project=desktop`)",
    "> con respuestas reales del servidor de pruebas. Tokens, correos e identificadores están enmascarados.",
    "> Las respuestas largas se recortan; el esquema completo está en `docs/api/openapi.json`.",
    "",
    ...sections.flatMap((section) => [section, ""]),
  ].join("\n");
  writeFileSync(join(process.cwd(), "docs", "flutter", "ejemplos.md"), content);
}
