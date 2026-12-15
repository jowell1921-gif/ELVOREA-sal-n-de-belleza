import { describe, expect, it, vi } from "vitest";

import { advisorHealthReply } from "@/content/advisor";
import { createMemoryRateLimiter } from "@/lib/server/rate-limit";

import { advisorRequestSchema } from "./advisor-schemas";
import { answerWithRules, matchServices } from "./advisor-fallback";
import { isHealthQuestion, redactPersonalData } from "./advisor-guard";
import { buildKnowledge, knowledgeToPrompt, type PublicClubProgram } from "./advisor-knowledge";
import { buildSystemInstruction, cleanReply, linksForReply } from "./advisor-prompt";
import { createAdvisorService, QUOTA_PAUSE_MS } from "./advisor-service";
import { createGeminiClient, type GeminiClient, type GeminiResult } from "./gemini-client";

const club: PublicClubProgram = {
  windowMonths: 12,
  tiers: [
    { name: "Essential", minVisits: 1, description: "Desde tu primera visita.", benefits: [] },
    {
      name: "Premium",
      minVisits: 4,
      description: "Al alcanzar las visitas.",
      benefits: [{ title: "Acceso anticipado", description: "Promociones antes que nadie." }],
    },
  ],
};
const knowledge = buildKnowledge(club);

const ask = (text: string) => ({ messages: [{ role: "user" as const, text }] });

describe("salvaguardas", () => {
  it("oculta correos, teléfonos y documentos", () => {
    const text = redactPersonalData(
      "Soy ana.lopez@correo.es, mi móvil es +34 612 345 678 y mi DNI 12345678Z",
    );
    expect(text).not.toMatch(/ana\.lopez|612|12345678Z/);
    expect(text).toContain("[correo]");
    expect(text).toContain("[teléfono]");
    expect(text).toContain("[documento]");
  });

  it("detecta preguntas de salud y deja pasar las de belleza", () => {
    expect(isHealthQuestion("Se me cae mucho el pelo, ¿qué hago?")).toBe(true);
    expect(isHealthQuestion("Tengo dermatitis en el cuero cabelludo")).toBe(true);
    expect(isHealthQuestion("¿Puedo teñirme estando embarazada?")).toBe(true);
    expect(isHealthQuestion("¿Qué diferencia hay entre mechas y balayage?")).toBe(false);
    expect(isHealthQuestion("Tengo el pelo fino, ¿qué corte me recomendáis?")).toBe(false);
  });
});

describe("contrato", () => {
  it("exige que el último mensaje sea de la persona y acota tamaños", () => {
    expect(advisorRequestSchema.safeParse(ask("Hola")).success).toBe(true);
    expect(
      advisorRequestSchema.safeParse({ messages: [{ role: "assistant", text: "Hola" }] }).success,
    ).toBe(false);
    expect(advisorRequestSchema.safeParse(ask("x".repeat(501))).success).toBe(false);
    expect(
      advisorRequestSchema.safeParse({
        messages: Array.from({ length: 13 }, () => ask("a").messages[0]),
      }).success,
    ).toBe(false);
  });
});

describe("conocimiento", () => {
  it("usa la carta real, el horario y solo ventajas aprobadas", () => {
    const prompt = knowledgeToPrompt(knowledge);
    expect(prompt).toContain("Balayage — desde 115\u00a0€, 3 h.");
    expect(prompt).toContain("Lunes Cerrado");
    expect(prompt).toContain("PROYECTO DE DEMOSTRACIÓN");
    expect(prompt).toContain("Ventaja aprobada: Acceso anticipado");
    expect(knowledgeToPrompt(buildKnowledge(null))).toContain("no hay datos del programa");
  });

  it("las instrucciones prohíben inventar y diagnosticar", () => {
    const system = buildSystemInstruction(knowledge);
    expect(system).toMatch(/No inventes precios/);
    expect(system).toMatch(/No diagnostiques/);
    expect(system).toContain("CONTEXTO:");
  });
});

describe("modo básico", () => {
  it("encuentra servicios por nombre y sinónimos", () => {
    expect(matchServices("¿Cuánto dura una manicura semipermanente?", knowledge)[0]?.slug).toBe(
      "manicura-semipermanente",
    );
    expect(
      matchServices("¿Qué diferencia hay entre mechas y balayage?", knowledge).map((s) => s.slug),
    ).toContain("balayage");
    expect(matchServices("me arreglo la barba", knowledge)[0]?.slug).toBe("arreglo-de-barba");
    expect(matchServices("¿qué tiempo hace hoy?", knowledge)).toEqual([]);
  });

  it("responde precio y duración con enlace de reserva", () => {
    const answer = answerWithRules("¿Cuánto cuesta el balayage?", knowledge);
    expect(answer.reply).toContain("desde 115\u00a0€");
    expect(answer.links[0]).toEqual({
      label: "Reservar balayage",
      href: "/reservar?servicio=balayage",
    });
  });

  it("responde horario, ubicación (como demo), club y reservas", () => {
    expect(answerWithRules("¿Qué horario tenéis?", knowledge).reply).toContain(
      "Martes: 10:00–20:00",
    );
    expect(answerWithRules("¿Dónde estáis?", knowledge).reply).toMatch(/ficticia/);
    expect(answerWithRules("¿Cómo funciona el Beauty Club?", knowledge).reply).toContain(
      "Premium, desde 4 visitas",
    );
    expect(answerWithRules("Quiero pedir cita", knowledge).links[0]?.href).toBe("/reservar");
  });

  it("explica las dudas habituales con datos de la carta", () => {
    const mechas = answerWithRules("¿Qué diferencia hay entre mechas y balayage?", knowledge);
    expect(mechas.reply).toMatch(/mano alzada/);
    expect(mechas.links.map((link) => link.href)).toEqual([
      "/reservar?servicio=balayage",
      "/reservar?servicio=tinte-raiz",
    ]);
    expect(
      answerWithRules("Tengo el pelo fino, ¿qué corte me recomendáis?", knowledge).reply,
    ).toMatch(/Corte y peinado: desde 38/);
  });

  it("no diagnostica y reconoce lo que no sabe", () => {
    expect(answerWithRules("Tengo alopecia, ¿qué me pongo?", knowledge).reply).toBe(
      advisorHealthReply,
    );
    expect(answerWithRules("¿Quién ganó el partido?", knowledge).reply).toMatch(
      /no tengo una respuesta/,
    );
  });
});

describe("limpieza de respuestas", () => {
  it("quita markdown y crea enlaces solo para servicios de la carta", () => {
    expect(cleanReply("**Balayage**\n* uno\n- dos\n## Título\n[Reserva](/reservar)")).toBe(
      "Balayage\n• uno\n• dos\nTítulo\nReserva (/reservar)",
    );
    const links = linksForReply(
      "Te recomiendo el Balayage o un Tinte de raíz. Y un masaje tailandés.",
      knowledge,
    );
    expect(links.map((link) => link.href)).toEqual([
      "/reservar?servicio=tinte-raiz",
      "/reservar?servicio=balayage",
    ]);
  });
});

function fakeGemini(results: GeminiResult[]): GeminiClient & { calls: number } {
  const client = {
    calls: 0,
    async generate() {
      client.calls += 1;
      return results.shift() ?? { ok: true as const, text: "Respuesta" };
    },
  };
  return client;
}

function service(
  gemini: GeminiClient | null,
  overrides: { budget?: number; now?: () => number } = {},
) {
  return createAdvisorService({
    gemini,
    loadClub: async () => club,
    ipRateLimiter: createMemoryRateLimiter({ name: "t", requests: 3, windowSeconds: 600 }),
    dailyBudget: createMemoryRateLimiter({
      name: "d",
      requests: overrides.budget ?? 100,
      windowSeconds: 86_400,
    }),
    hashIp: (ip) => `h:${ip}`,
    reportError: vi.fn(),
    now: overrides.now,
  });
}

describe("servicio del asistente", () => {
  it("sin clave responde en modo básico", async () => {
    const result = await service(null).ask({ body: ask("¿Qué horario tenéis?"), ip: "1.1.1.1" });
    expect(result).toMatchObject({ status: "success", mode: "fallback" });
  });

  it("con Gemini responde con IA, limpia el texto y añade enlaces de la carta", async () => {
    const gemini = fakeGemini([{ ok: true, text: "Te va bien un **Corte y peinado** (38 €)." }]);
    const result = await service(gemini).ask({ body: ask("Pelo fino"), ip: "1.1.1.1" });
    expect(result).toEqual({
      status: "success",
      mode: "ai",
      reply: "Te va bien un Corte y peinado (38 €).",
      links: [{ label: "Reservar corte y peinado", href: "/reservar?servicio=corte-y-peinado" }],
    });
  });

  it("no envía datos personales a Gemini", async () => {
    const generate = vi.fn(async () => ({ ok: true as const, text: "Vale" }));
    await service({ generate }).ask({
      body: ask("Escríbeme a ana@correo.es o al 612345678"),
      ip: "1.1.1.1",
    });
    const sent = JSON.stringify(generate.mock.calls[0]);
    expect(sent).not.toContain("ana@correo.es");
    expect(sent).not.toContain("612345678");
  });

  it("las preguntas de salud no llegan a Gemini", async () => {
    const gemini = fakeGemini([]);
    const result = await service(gemini).ask({ body: ask("Tengo psoriasis"), ip: "1.1.1.1" });
    expect(gemini.calls).toBe(0);
    expect(result).toMatchObject({ status: "success", reply: advisorHealthReply });
  });

  it("si se agota la cuota pasa a modo básico y deja de insistir un rato", async () => {
    let clock = 0;
    const gemini = fakeGemini([{ ok: false, reason: "quota" }]);
    const advisor = service(gemini, { now: () => clock });
    expect(await advisor.ask({ body: ask("¿Balayage?"), ip: "1.1.1.1" })).toMatchObject({
      mode: "fallback",
    });
    await advisor.ask({ body: ask("¿Balayage?"), ip: "2.2.2.2" });
    expect(gemini.calls).toBe(1);
    clock += QUOTA_PAUSE_MS;
    await advisor.ask({ body: ask("¿Balayage?"), ip: "3.3.3.3" });
    expect(gemini.calls).toBe(2);
  });

  it("respeta el presupuesto diario y el límite por IP", async () => {
    const gemini = fakeGemini([]);
    const advisor = service(gemini, { budget: 1 });
    await advisor.ask({ body: ask("¿Balayage?"), ip: "1.1.1.1" });
    expect(await advisor.ask({ body: ask("¿Balayage?"), ip: "1.1.1.1" })).toMatchObject({
      mode: "fallback",
    });
    expect(gemini.calls).toBe(1);
    await advisor.ask({ body: ask("¿Balayage?"), ip: "1.1.1.1" });
    expect(await advisor.ask({ body: ask("¿Balayage?"), ip: "1.1.1.1" })).toMatchObject({
      status: "rateLimited",
    });
  });

  it("rechaza historiales no válidos", async () => {
    expect(await service(null).ask({ body: { messages: [] }, ip: null })).toEqual({
      status: "invalid",
    });
  });
});

describe("cliente de Gemini", () => {
  const request = {
    systemInstruction: "Sistema",
    turns: [{ role: "user" as const, text: "Hola" }],
    maxOutputTokens: 100,
  };

  it("envía la clave en la cabecera y el sistema aparte, y lee el texto", async () => {
    const fetchMock = vi.fn(async () =>
      Response.json({
        candidates: [{ content: { parts: [{ text: "Hola, " }, { text: "¿qué tal?" }] } }],
      }),
    );
    const client = createGeminiClient({ apiKey: "clave", model: "modelo-x", fetch: fetchMock });
    expect(await client.generate(request)).toEqual({ ok: true, text: "Hola, ¿qué tal?" });
    const [url, init] = fetchMock.mock.calls[0] as unknown as [string, RequestInit];
    expect(url).toBe(
      "https://generativelanguage.googleapis.com/v1beta/models/modelo-x:generateContent",
    );
    expect((init.headers as Record<string, string>)["x-goog-api-key"]).toBe("clave");
    const body = JSON.parse(init.body as string);
    expect(body.system_instruction.parts[0].text).toBe("Sistema");
    expect(body.contents).toEqual([{ role: "user", parts: [{ text: "Hola" }] }]);
    expect(body.generationConfig).not.toHaveProperty("temperature");
  });

  it("clasifica los fallos", async () => {
    const make = (response: Response | Error) =>
      createGeminiClient({
        apiKey: "k",
        model: "m",
        fetch: vi.fn(async () => {
          if (response instanceof Error) throw response;
          return response;
        }),
      });
    expect(await make(new Response("", { status: 429 })).generate(request)).toEqual({
      ok: false,
      reason: "quota",
    });
    expect(await make(new Response("", { status: 403 })).generate(request)).toEqual({
      ok: false,
      reason: "config",
    });
    expect(await make(new Response("", { status: 503 })).generate(request)).toEqual({
      ok: false,
      reason: "unavailable",
    });
    expect(await make(new Error("red")).generate(request)).toEqual({
      ok: false,
      reason: "unavailable",
    });
    expect(
      await make(Response.json({ candidates: [{ finishReason: "SAFETY" }] })).generate(request),
    ).toEqual({ ok: false, reason: "blocked" });
  });
});
