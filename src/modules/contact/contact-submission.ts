import { CONTACT_ENDPOINT, contactResponseSchema, type ContactResponseStatus } from "./contact-api";
import type { ContactData } from "./contact-schema";

/** Contrato entre el formulario y quien procesa el envío (inyectable en las pruebas). */
export type ContactSubmitter = (
  data: ContactData,
  turnstileToken: string,
) => Promise<ContactResponseStatus>;

/** Envía el mensaje a la API. Cualquier respuesta inesperada o fallo de red cuenta como `error`. */
export const submitContactMessage: ContactSubmitter = async (data, turnstileToken) => {
  try {
    const response = await fetch(CONTACT_ENDPOINT, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ ...data, turnstileToken }),
    });
    const parsed = contactResponseSchema.safeParse(await response.json());
    return parsed.success ? parsed.data.status : "error";
  } catch {
    return "error";
  }
};
