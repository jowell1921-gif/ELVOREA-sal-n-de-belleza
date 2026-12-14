/**
 * Salvaguardas que se aplican ANTES de llamar a Gemini (E-029):
 * - Se ocultan los datos personales que la persona escriba sin querer (correo, teléfono, DNI/NIE):
 *   no deben salir hacia Google, cuyo nivel gratuito puede usar el contenido.
 * - Las preguntas de salud reciben una respuesta fija: el asistente no diagnostica ni prescribe.
 */

const EMAIL = /[\w.+-]+@[\w-]+(?:\.[\w-]+)+/g;
// Nueve o más cifras con espacios, puntos o guiones opcionales (con o sin prefijo +34).
const PHONE = /(?:\+\d{1,3}[\s.-]?)?(?:\d[\s.-]?){8,}\d/g;
const DNI_NIE = /\b[XYZxyz]?\d{7,8}[A-Za-z]\b/g;

/** Sustituye correos, teléfonos y documentos por marcas neutras. */
export function redactPersonalData(text: string): string {
  return text
    .replace(EMAIL, "[correo]")
    .replace(DNI_NIE, "[documento]")
    .replace(PHONE, "[teléfono]");
}

/** Minúsculas y sin tildes, para comparar palabras clave. */
export function normalizeText(text: string): string {
  return text.toLowerCase().normalize("NFD").replace(/[̀-ͯ]/g, "");
}

// Raíces de palabras que indican un problema de salud (sobre texto normalizado, sin tildes).
const HEALTH_PATTERNS = [
  /\balopecia/,
  /\bcalvicie/,
  /\bcaida\b.*\b(pelo|cabello)/,
  /\bse me (cae|caen|esta cayendo)\b/,
  /\bdermatitis/,
  /\bpsoriasis/,
  /\beccema/,
  /\bseborre/,
  /\binfecci/,
  /\bhongo/,
  /\balergi/,
  /\balergic/,
  /\birritaci/,
  /\bquemadur/,
  /\bherida/,
  /\bsarpullido/,
  /\bronchas?\b/,
  /\bpicor/,
  /\bme pica\b/,
  /\bacne\b/,
  /\bembaraz/,
  /\blactancia/,
  /\bmedicament/,
  /\benfermedad/,
  /\bcancer/,
  /\bquimio/,
  /\bdiagnost/,
  /\bmedico\b/,
  /\bdermatolog/,
];

/** true si la pregunta trata de un problema de salud (cuero cabelludo, piel, uñas…). */
export function isHealthQuestion(text: string): boolean {
  const normalized = normalizeText(text);
  return HEALTH_PATTERNS.some((pattern) => pattern.test(normalized));
}
