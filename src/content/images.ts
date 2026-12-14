/**
 * Registro central de imágenes (E-007). Cada imagen esperada se declara UNA sola vez aquí.
 *
 * - `file`: ruta dentro de `public/images/` SIN extensión. El propietario puede guardar la
 *   imagen como .avif, .webp, .jpg o .png: el manifiesto generado detecta cuál existe.
 * - `width` / `height`: dimensiones recomendadas (también definen la relación de aspecto del hueco).
 * - `focus`: punto de interés (CSS `object-position`) para que el recorte no corte a la persona
 *   cuando el archivo no tiene la proporción del hueco. Por defecto, el centro.
 * - Las especificaciones visuales y los prompts están en `IMAGE_ASSETS.md`.
 *
 * Mientras un archivo no existe, la web muestra un marcador de diseño (nunca una imagen rota).
 *
 * Todas las fotografías entregadas viven en `public/images/gallery/` (decisión del propietario,
 * E-022): cada hueco de la web apunta a una de ellas, así ninguna se duplica en disco.
 */
export type ImageEntry = {
  file: string;
  alt: string;
  width: number;
  height: number;
  focus?: string;
};

const portrait = { width: 1200, height: 1500 } as const; // 4:5
const square = { width: 1200, height: 1200 } as const; // 1:1
const landscape = { width: 1800, height: 1200 } as const; // 3:2

export const imageRegistry = {
  // Los tres espejos del hero declaran la proporción con la que se pintan (5:7 y 5:8), no la del
  // archivo: así la web calcula bien cuánto se amplía la foto al recortarla y pide una versión
  // lo bastante grande (E-023, E-028).
  "hero.main": {
    file: "gallery/gallery-melena-ondas",
    alt: "Clienta de perfil con melena larga, oscura y ondulada, sentada en el salón ELVOREA",
    width: 1500,
    height: 2100,
    focus: "47% 50%",
  },
  // Espejos laterales del hero (E-027): la fila de tres arcos de la Home.
  "hero.left": {
    file: "gallery/gallery-07",
    alt: "Peluquera ajustando un bob corto y rubio frente al espejo",
    width: 1000,
    height: 1600,
    focus: "50% 35%",
  },
  "hero.right": {
    file: "gallery/gallery-09",
    alt: "Recogido en el tocador con luz de aro, en blanco y negro",
    width: 1000,
    height: 1600,
    focus: "40% 50%",
  },
  "salon.interior": {
    file: "gallery/corte-rizos",
    alt: "Clienta sonriente con melena rizada corta mientras la peluquera revisa el corte",
    ...portrait,
    focus: "33% 45%",
  },
  "salon.detail": {
    file: "gallery/gallery-06",
    alt: "Clienta con chaqueta oscura frente al espejo mientras le preparan el peinado",
    ...square,
    focus: "62% 50%",
  },
  "beauty.club": {
    file: "gallery/salon-espacio-abierto",
    alt: "Estilista y clienta junto a un tocador con luces en un salón luminoso de tonos rosados",
    ...portrait,
    focus: "38% 50%",
  },
  "beauty.advisor": {
    file: "gallery/gallery-08",
    alt: "Peluquera revisando la media melena de una clienta con capa antes del corte",
    ...square,
    focus: "65% 50%",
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
    file: "gallery/gallery-07",
    alt: "Peluquera ajustando un bob corto y rubio frente al espejo",
    ...portrait,
    focus: "50% 35%",
  },
  "services.peluqueria-masculina": {
    file: "gallery/gallery-02",
    alt: "Degradado masculino con barba perfilada",
    ...portrait,
  },
  "services.coloracion": {
    file: "gallery/gallery-01",
    alt: "Melena a la altura del hombro con mechas rubias, vista de espaldas",
    ...portrait,
    focus: "57% 50%",
  },
  "services.tratamientos-capilares": {
    file: "gallery/gallery-04",
    alt: "Lavado con masaje capilar en el lavacabezas",
    ...portrait,
    focus: "25% 50%",
  },
  "services.manicura-pedicura": {
    file: "gallery/pedicura",
    alt: "Pedicura: la profesional trabaja las uñas del pie de un cliente",
    ...portrait,
    focus: "45% 60%",
  },
  "services.estetica-facial": {
    file: "gallery/tratamiento-facial",
    alt: "Masaje facial relajante con la clienta tumbada en la camilla",
    ...portrait,
  },
  "services.maquillaje": {
    file: "gallery/gallery-09",
    alt: "Maquilladora trabajando en el tocador con luz de aro, en blanco y negro",
    ...portrait,
    focus: "40% 50%",
  },
  "services.tratamientos-belleza": {
    file: "gallery/cejas-pestanas",
    alt: "Profesional de cejas y pestañas junto a su clienta frente a un espejo con luces",
    ...portrait,
  },
  // Galería (vista previa de la Home; la galería completa llega en la Fase 2)
  "gallery.01": {
    file: "gallery/gallery-01",
    alt: "Melena a la altura del hombro con mechas rubias, vista de espaldas",
    ...portrait,
    focus: "57% 50%",
  },
  "gallery.02": {
    file: "gallery/gallery-02",
    alt: "Degradado masculino con barba perfilada",
    ...square,
  },
  "gallery.03": {
    file: "gallery/clienta-gafas-salon",
    alt: "Clienta con gafas y melena castaña sentada en un sillón del salón ELVOREA",
    ...portrait,
    focus: "52% 50%",
  },
  "gallery.04": {
    file: "gallery/gallery-04",
    alt: "Lavado con masaje capilar en el lavacabezas",
    ...landscape,
    focus: "25% 50%",
  },
  "gallery.05": { file: "gallery/gallery-05", alt: "Trenzas de raíz largas", ...portrait },
  // Galería completa: fotografías de banco de imágenes libre (IMAGE_ASSETS.md, «Procedencia»)
  "gallery.06": {
    file: "gallery/gallery-06",
    alt: "Clienta con chaqueta oscura frente al espejo mientras le preparan el peinado",
    ...landscape,
  },
  "gallery.07": {
    file: "gallery/gallery-07",
    alt: "Peluquera ajustando un bob corto y rubio frente al espejo",
    width: 1334,
    height: 2000,
  },
  "gallery.08": {
    file: "gallery/gallery-08",
    alt: "Peluquera revisando la media melena de una clienta con capa antes del corte",
    ...landscape,
    focus: "65% 50%",
  },
  "gallery.09": {
    file: "gallery/gallery-09",
    alt: "Recogido en el tocador con luz de aro, en blanco y negro",
    ...landscape,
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
  // Beauty Challenge (Fase 6): un hueco por respuesta y por perfil, para poder sustituir cada
  // imagen sin tocar el juego. De momento reutilizan fotos ya entregadas (D1).
  "challenge.estilo-natural": {
    file: "gallery/gallery-melena-ondas",
    alt: "Clienta de perfil con melena larga, oscura y ondulada, sentada en el salón",
    ...portrait,
  },
  "challenge.estilo-pulido": {
    file: "gallery/gallery-02",
    alt: "Degradado masculino con barba perfilada",
    ...portrait,
  },
  "challenge.estilo-color": {
    file: "gallery/gallery-01",
    alt: "Melena a la altura del hombro con mechas rubias, vista de espaldas",
    ...portrait,
    focus: "57% 50%",
  },
  "challenge.estilo-facil": {
    file: "gallery/corte-rizos",
    alt: "Clienta sonriente con melena rizada corta mientras la peluquera revisa el corte",
    ...portrait,
    focus: "33% 45%",
  },
  "challenge.cambio-siempre": {
    file: "gallery/gallery-08",
    alt: "Peluquera revisando la media melena de una clienta con capa antes del corte",
    ...portrait,
    focus: "65% 50%",
  },
  "challenge.cambio-nota": {
    file: "gallery/gallery-07",
    alt: "Peluquera ajustando un bob corto y rubio frente al espejo",
    ...portrait,
    focus: "50% 35%",
  },
  "challenge.cambio-respiro": {
    file: "gallery/gallery-04",
    alt: "Lavado con masaje capilar en el lavacabezas",
    ...portrait,
    focus: "25% 50%",
  },
  "challenge.cabello-brillo": {
    file: "gallery/gallery-06",
    alt: "Clienta con chaqueta oscura frente al espejo mientras le preparan el peinado",
    ...portrait,
    focus: "62% 50%",
  },
  "challenge.cabello-recogido": {
    file: "gallery/gallery-09",
    alt: "Recogido en el tocador con luz de aro, en blanco y negro",
    ...portrait,
    focus: "40% 50%",
  },
  "challenge.cabello-trenzas": {
    file: "gallery/gallery-05",
    alt: "Trenzas de raíz largas",
    ...portrait,
  },
  "challenge.cabello-corte": {
    file: "gallery/clienta-gafas-salon",
    alt: "Clienta con gafas y melena castaña sentada en un sillón del salón ELVOREA",
    ...portrait,
    focus: "52% 50%",
  },
  "challenge.tiempo-rapido": {
    file: "gallery/salon-espacio-abierto",
    alt: "Estilista y clienta junto a un tocador con luces en un salón luminoso de tonos rosados",
    ...portrait,
    focus: "38% 50%",
  },
  "challenge.tiempo-hora": {
    file: "gallery/cejas-pestanas",
    alt: "Profesional de cejas y pestañas junto a su clienta frente a un espejo con luces",
    ...portrait,
  },
  "challenge.tiempo-tarde": {
    file: "gallery/tratamiento-facial",
    alt: "Masaje facial relajante con la clienta tumbada en la camilla",
    ...portrait,
  },
  "challenge.perfil-natural-luminoso": {
    file: "gallery/gallery-melena-ondas",
    alt: "Clienta de perfil con melena larga, oscura y ondulada, sentada en el salón",
    ...portrait,
  },
  "challenge.perfil-cuidado-bienestar": {
    file: "gallery/tratamiento-facial",
    alt: "Masaje facial relajante con la clienta tumbada en la camilla",
    ...portrait,
  },
  "challenge.perfil-clasico-impecable": {
    file: "gallery/gallery-02",
    alt: "Degradado masculino con barba perfilada",
    ...portrait,
  },
  "challenge.perfil-atrevido-creativo": {
    file: "gallery/gallery-01",
    alt: "Melena a la altura del hombro con mechas rubias, vista de espaldas",
    ...portrait,
    focus: "57% 50%",
  },
  "challenge.perfil-practico": {
    file: "gallery/gallery-08",
    alt: "Peluquera revisando la media melena de una clienta con capa antes del corte",
    ...portrait,
    focus: "65% 50%",
  },
} as const satisfies Record<string, ImageEntry>;

export type ImageKey = keyof typeof imageRegistry;

export function isImageKey(value: string): value is ImageKey {
  return Object.hasOwn(imageRegistry, value);
}
