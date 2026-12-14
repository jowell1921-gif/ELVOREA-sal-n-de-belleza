/**
 * Textos fijos del Beauty Advisor (Fase 7, E-029): saludo, sugerencias rápidas y avisos. Lo que el
 * asistente sabe del salón NO vive aquí: se construye en cada respuesta desde la carta, el horario y
 * el Beauty Club (`src/modules/advisor/advisor-knowledge.ts`), para que nunca se desfase.
 */

export const ADVISOR_NAME = "Beauty Advisor";

export const advisorWelcome =
  "Hola, soy el Beauty Advisor de ELVOREA. Te explico servicios, precios, horarios y el Beauty Club, y te ayudo a elegir antes de reservar. ¿En qué te ayudo?";

/** Preguntas de un toque (widget, Home y app). */
export const advisorSuggestions = [
  "¿Qué diferencia hay entre mechas y balayage?",
  "Tengo el pelo fino, ¿qué corte me recomendáis?",
  "¿Cuánto dura una manicura semipermanente?",
  "¿Qué horario tenéis?",
  "¿Cómo funciona el Beauty Club?",
] as const;

/** Aviso permanente bajo el campo de texto: privacidad y límites del asistente. */
export const advisorNotice =
  "Asistente virtual con IA (Gemini, de Google). No escribas datos personales ni de salud: las conversaciones no se guardan aquí, pero el servicio gratuito de Google puede usarlas para mejorar sus productos. No sustituye la opinión de un profesional.";

/** Respuesta fija ante preguntas de salud: el asistente no diagnostica ni prescribe (§11). */
export const advisorHealthReply =
  "Eso es algo que debe valorar un profesional sanitario: no puedo diagnosticar problemas del cuero cabelludo, de la piel ni de las uñas, ni recomendar tratamientos médicos. Te aconsejo consultarlo con tu dermatólogo o tu médico. Si lo que buscas es cuidado y bienestar, puedo contarte qué tratamientos capilares y faciales ofrecemos.";
