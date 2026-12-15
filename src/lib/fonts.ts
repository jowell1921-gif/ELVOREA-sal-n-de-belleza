import { Fraunces, Hanken_Grotesk } from "next/font/google";

/**
 * Tipografías autoalojadas por next/font: sin peticiones a Google desde el navegador (privacidad y
 * rendimiento) y sin saltos de diseño al cargar.
 * - Fraunces: serif editorial de contraste moderado, con tamaño óptico y eje «SOFT» (curvas más
 *   suaves), para titulares y logotipo. Sustituye a Bodoni Moda (E-025): sus trazos finos se perdían
 *   sobre el fondo crema y los titulares grandes costaban de leer.
 * - Hanken Grotesk: sans serif neutra y muy legible, para texto e interfaz.
 *
 * Solo el subconjunto «latin» (E-031): cubre el español completo (tildes, ñ, ü, ¿¡, «», €). El
 * «latin-ext» duplicaba los archivos que se precargan en cada página sin aportar ningún carácter.
 */
export const fraunces = Fraunces({
  subsets: ["latin"],
  style: ["normal", "italic"],
  axes: ["opsz", "SOFT"],
  variable: "--font-fraunces",
  display: "swap",
});

export const hanken = Hanken_Grotesk({
  subsets: ["latin"],
  variable: "--font-hanken",
  display: "swap",
});
