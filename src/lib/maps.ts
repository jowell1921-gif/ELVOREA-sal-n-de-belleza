/** URLs de OpenStreetMap. Funciones puras: se usan desde el servidor y desde el cliente. */

/** Margen del recuadro visible alrededor del punto (en grados, unos 600 m). */
const BBOX_DELTA = 0.006;

export function buildOsmEmbedUrl(latitude: number, longitude: number): string {
  const bbox = [
    longitude - BBOX_DELTA,
    latitude - BBOX_DELTA / 2,
    longitude + BBOX_DELTA,
    latitude + BBOX_DELTA / 2,
  ]
    .map((value) => value.toFixed(5))
    .join(",");
  return `https://www.openstreetmap.org/export/embed.html?bbox=${bbox}&layer=mapnik&marker=${latitude},${longitude}`;
}

export function buildOsmLinkUrl(latitude: number, longitude: number): string {
  return `https://www.openstreetmap.org/?mlat=${latitude}&mlon=${longitude}#map=17/${latitude}/${longitude}`;
}
