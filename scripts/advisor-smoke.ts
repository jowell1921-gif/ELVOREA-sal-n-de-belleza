/**
 * Prueba manual del Beauty Advisor con Gemini real (no forma parte de la suite):
 * `npx tsx --env-file=.env.local scripts/advisor-smoke.ts "pregunta"`. Usa el nivel gratuito.
 */
import { buildKnowledge } from "@/modules/advisor/advisor-knowledge";
import { buildSystemInstruction, cleanReply } from "@/modules/advisor/advisor-prompt";
import { createGeminiClient } from "@/modules/advisor/gemini-client";

const apiKey = process.env.GEMINI_API_KEY;
const model = process.env.GEMINI_MODEL || "gemini-3.5-flash-lite";
if (!apiKey) throw new Error("Falta GEMINI_API_KEY en .env.local");

async function main(key: string) {
  const question = process.argv[2] ?? "Tengo el pelo fino y liso, ¿qué me recomendáis?";
  const client = createGeminiClient({ apiKey: key, model });
  const started = Date.now();
  const result = await client.generate({
    systemInstruction: buildSystemInstruction(buildKnowledge(null)),
    turns: [{ role: "user", text: question }],
    maxOutputTokens: 600,
  });
  console.log(`Modelo: ${model} · ${Date.now() - started} ms`);
  console.log(result.ok ? cleanReply(result.text) : `Fallo: ${result.reason}`);
}

void main(apiKey);
