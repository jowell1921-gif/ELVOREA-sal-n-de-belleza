/**
 * Registro central de imágenes (E-007). Cada imagen esperada se declara UNA sola vez aquí.
 *
 * - `file`: ruta dentro de `public/images/` SIN extensión. El propietario puede guardar la
 *   imagen como .avif, .webp, .jpg o .png: el manifiesto generado detecta cuál existe.
 * - `width` / `height`: dimensiones recomendadas (también definen la relación de aspecto).
 * - Las especificaciones visuales y los prompts están en `IMAGE_ASSETS.md`.
 *
 * Mientras un archivo no existe, la web muestra un marcador de diseño (nunca una imagen rota).
 */
export type ImageEntry = {
  file: string;
  alt: string;
  width: number;
  height: number;
};

const portrait = { width: 1200, height: 1500 } as const; // 4:5
const square = { width: 1200, height: 1200 } as const; // 1:1
const landscape = { width: 1800, height: 1200 } as const; // 3:2

export const imageRegistry = {
  "hero.main": {
    file: "hero/hero-main",
    alt: "Persona con el cabello recién peinado frente al espejo en arco del salón",
    width: 1600,
    height: 2000,
  },
  "salon.interior": {
    file: "salon/salon-interior",
    alt: "Interior del salón con tocadores de espejo en arco y luz natural",
    ...portrait,
  },
  "salon.detail": {
    file: "salon/salon-detail",
    alt: "Detalle de herramientas de peluquería sobre una encimera de piedra clara",
    ...square,
  },
  "beauty.club": {
    file: "beauty/beauty-club",
    alt: "Ambiente cálido del salón al atardecer",
    ...portrait,
  },
  "beauty.advisor": {
    file: "beauty/beauty-advisor",
    alt: "Muestras de color de cabello y productos sobre una mesa de consulta",
    ...square,
  },
  // Equipo (ficticio)
  "team.lucia-ferrer": {
    file: "team/team-lucia-ferrer",
    alt: "Retrato de Lucía Ferrer",
    ...portrait,
  },
  "team.marco-alonso": {
    file: "team/team-marco-alonso",
    alt: "Retrato de Marco Alonso",
    ...portrait,
  },
  "team.dani-ruiz": { file: "team/team-dani-ruiz", alt: "Retrato de Dani Ruiz", ...portrait },
  "team.ines-navarro": {
    file: "team/team-ines-navarro",
    alt: "Retrato de Inés Navarro",
    ...portrait,
  },
  "team.sara-molina": { file: "team/team-sara-molina", alt: "Retrato de Sara Molina", ...portrait },
  // Portadas de categorías de servicio
  "services.peluqueria-femenina": {
    file: "services/service-peluqueria-femenina",
    alt: "Corte de melena con tijera",
    ...portrait,
  },
  "services.peluqueria-masculina": {
    file: "services/service-peluqueria-masculina",
    alt: "Corte masculino con acabado texturizado",
    ...portrait,
  },
  "services.coloracion": {
    file: "services/service-coloracion",
    alt: "Aplicación de balayage con pincel",
    ...portrait,
  },
  "services.tratamientos-capilares": {
    file: "services/service-tratamientos-capilares",
    alt: "Masaje capilar durante un tratamiento de hidratación",
    ...portrait,
  },
  "services.barberia": {
    file: "services/service-barberia",
    alt: "Afeitado clásico con navaja y toalla caliente",
    ...portrait,
  },
  "services.manicura-pedicura": {
    file: "services/service-manicura-pedicura",
    alt: "Manicura en tonos nude",
    ...portrait,
  },
  "services.estetica-facial": {
    file: "services/service-estetica-facial",
    alt: "Tratamiento facial con mascarilla",
    ...portrait,
  },
  "services.maquillaje": {
    file: "services/service-maquillaje",
    alt: "Maquillaje natural de evento",
    ...portrait,
  },
  "services.tratamientos-belleza": {
    file: "services/service-tratamientos-belleza",
    alt: "Lifting de pestañas en proceso",
    ...portrait,
  },
  // Galería (vista previa de la Home; la galería completa llega en la Fase 2)
  "gallery.01": { file: "gallery/gallery-01", alt: "Melena bob con ondas suaves", ...portrait },
  "gallery.02": {
    file: "gallery/gallery-02",
    alt: "Degradado masculino con barba perfilada",
    ...square,
  },
  "gallery.03": {
    file: "gallery/gallery-03",
    alt: "Uñas semipermanentes en tono arena",
    ...square,
  },
  "gallery.04": {
    file: "gallery/gallery-04",
    alt: "Balayage cobrizo sobre cabello largo",
    ...landscape,
  },
  "gallery.05": { file: "gallery/gallery-05", alt: "Recogido bajo para evento", ...portrait },
  // Galería completa (Fase 2)
  "gallery.06": {
    file: "gallery/gallery-06",
    alt: "Rubio frío con raíz difuminada",
    ...portrait,
  },
  "gallery.07": {
    file: "gallery/gallery-07",
    alt: "Ondas al agua de estilo clásico",
    ...portrait,
  },
  "gallery.08": {
    file: "gallery/gallery-08",
    alt: "Manicura francesa en uñas almendradas cortas",
    ...square,
  },
  "gallery.09": {
    file: "gallery/gallery-09",
    alt: "Melena oscura con mucho brillo tras un tratamiento",
    ...portrait,
  },
  "gallery.10": {
    file: "gallery/gallery-10",
    alt: "Primer plano de pestañas naturales con lifting",
    ...square,
  },
  "gallery.11": {
    file: "gallery/gallery-11",
    alt: "Antes y después: de melena larga a corte pixie texturizado",
    ...landscape,
  },
  "gallery.12": {
    file: "gallery/gallery-12",
    alt: "Antes y después: de castaño oscuro a balayage miel",
    ...landscape,
  },
} as const satisfies Record<string, ImageEntry>;

export type ImageKey = keyof typeof imageRegistry;

export function isImageKey(value: string): value is ImageKey {
  return Object.hasOwn(imageRegistry, value);
}
