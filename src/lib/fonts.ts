import { Bodoni_Moda, Hanken_Grotesk } from "next/font/google";

/**
 * Tipografías autoalojadas por next/font: sin peticiones a Google desde el navegador (privacidad y
 * rendimiento) y sin saltos de diseño al cargar.
 * - Bodoni Moda: didona de alto contraste con eje de tamaño óptico, para titulares y logotipo.
 * - Hanken Grotesk: sans serif neutra y muy legible, para texto e interfaz.
 */
export const bodoni = Bodoni_Moda({
  subsets: ["latin", "latin-ext"],
  style: ["normal", "italic"],
  axes: ["opsz"],
  variable: "--font-bodoni",
  display: "swap",
});

export const hanken = Hanken_Grotesk({
  subsets: ["latin", "latin-ext"],
  variable: "--font-hanken",
  display: "swap",
});
