import { z } from "zod";

import { testimonialSchema } from "./schemas";

/**
 * Opiniones FICTICIAS de la demo (E-002). La interfaz siempre las identifica como tales.
 * En un salón real se sustituirían por reseñas reales, con el consentimiento de sus autores.
 */
export const testimonials = z.array(testimonialSchema).parse([
  {
    id: "testimonio-balayage",
    author: "Clienta ficticia",
    quote:
      "Llevaba años sin atreverme con el rubio. Lucía me explicó cómo iba a crecer el color y acertó: tres meses después sigue bonito.",
    serviceSlug: "balayage",
  },
  {
    id: "testimonio-barba",
    author: "Cliente ficticio",
    quote: "El afeitado con toalla caliente es mi momento de la semana. Puntuales y sin prisas.",
    serviceSlug: "afeitado-clasico",
  },
  {
    id: "testimonio-corte",
    author: "Persona cliente ficticia",
    quote:
      "Pedí un corte sin pensar en si era «de chico» o «de chica», y por fin alguien lo entendió a la primera.",
    serviceSlug: "corte-y-peinado",
  },
]);
