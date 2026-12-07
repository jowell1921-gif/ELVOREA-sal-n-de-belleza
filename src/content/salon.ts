import { salonSchema } from "./schemas";

/**
 * Datos del establecimiento. ELVOREA es un PROYECTO DE DEMOSTRACIÓN (E-002): todos estos datos
 * son ficticios.
 * - Código postal 28000: no existe en Madrid (los códigos válidos empiezan en 28001).
 * - Correo con dominio `.example`, reservado por la IANA para ejemplos: nunca llega a nadie.
 * - Teléfonos con ceros, mostrados como texto, sin enlace `tel:` ni WhatsApp.
 * - Coordenadas de un punto genérico del centro, no de un local real.
 */
export const salon = salonSchema.parse({
  name: "ELVOREA",
  isDemo: true,
  description:
    "Salón de belleza unisex: peluquería, barbería, color, uñas, estética facial y maquillaje en un mismo espacio.",
  address: {
    street: "Calle del Ejemplo, 12",
    postalCode: "28000",
    city: "Madrid",
    region: "Comunidad de Madrid",
    country: "España",
  },
  phoneDisplay: "+34 900 000 000",
  whatsappDisplay: "+34 600 000 000",
  email: "hola@elvorea.example",
  // Punto genérico del centro de Madrid (Puerta del Sol): la dirección es ficticia, el mapa solo
  // ilustra la funcionalidad.
  geo: { latitude: 40.4168, longitude: -3.7038 },
  priceRange: "€€",
  timezone: "Europe/Madrid",
  openingHours: [
    { day: "monday", ranges: [] },
    { day: "tuesday", ranges: [{ opens: "10:00", closes: "20:00" }] },
    { day: "wednesday", ranges: [{ opens: "10:00", closes: "20:00" }] },
    { day: "thursday", ranges: [{ opens: "10:00", closes: "21:00" }] },
    { day: "friday", ranges: [{ opens: "10:00", closes: "21:00" }] },
    { day: "saturday", ranges: [{ opens: "09:30", closes: "15:00" }] },
    { day: "sunday", ranges: [] },
  ],
});
