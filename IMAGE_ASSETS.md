# ELVOREA — Imágenes del proyecto

Las imágenes las genera el propietario del proyecto con IA. Este documento dice **qué archivo crear, dónde guardarlo y cómo generarlo**.

## Cómo añadir una imagen

1. Genera la imagen con el prompt indicado (base de estilo + prompt específico).
2. Guárdala con el **nombre exacto** en su carpeta de `public/images/`. Formatos admitidos: `.avif`, `.webp`, `.jpg` o `.png`. Se recomienda WebP con calidad 80–85.
3. Reinicia `npm run dev` (o vuelve a compilar). La web la detecta sola y sustituye el marcador de diseño. No hace falta tocar código.

El registro técnico (ruta, texto alternativo y dimensiones) está en `src/content/images.ts`. Si cambias una imagen de forma que su descripción deje de ser correcta, actualiza allí su `alt`.

## Estado de entrega

Actualizado el 2026-12-14 (E-022): **todas las fotografías viven en `public/images/gallery/`** y cada hueco
de la web apunta a una de ellas desde `src/content/images.ts` (sin copias en disco). No queda ningún hueco
con el marcador de diseño. La sección «Equipo» se retiró (E-020), así que los retratos `team/*` ya no se usan.

### Qué foto ocupa cada hueco

Orden de la Home fijado por el propietario el 2026-12-14 (E-025): `gallery-melena-ondas`, `corte-rizos` y
`gallery-06` arriba; las tres fotos que ocupaban esos huecos bajan a los suyos. `clienta-gafas-salon` pasa al
hueco `gallery.03` (mosaico de la Home y galería).

| Hueco                             | Dónde se ve                                | Foto                                       |
| --------------------------------- | ------------------------------------------ | ------------------------------------------ |
| `hero.main`                       | Home: espejo central del hero              | `gallery-melena-ondas`                     |
| `hero.left`                       | Home: espejo izquierdo del hero            | `gallery-07` (bob rubio)                   |
| `hero.right`                      | Home: espejo derecho del hero              | `gallery-09` (luz de aro, B/N)             |
| `salon.interior`                  | Home: «Un salón sin secciones»             | `corte-rizos`                              |
| `salon.detail`                    | Home: «De la carta»                        | `gallery-06` (frente al espejo)            |
| `beauty.club`                     | Home y `/beauty-club`                      | `salon-espacio-abierto`                    |
| `beauty.advisor`                  | Home: Beauty Advisor                       | `gallery-08` (revisión de la media melena) |
| `services.peluqueria-femenina`    | `/servicios` y su categoría                | `gallery-07` (bob rubio)                   |
| `services.peluqueria-masculina`   | `/servicios` y su categoría                | `gallery-02` (compartida con Barbería)     |
| `services.coloracion`             | `/servicios` y su categoría                | `gallery-01`                               |
| `services.tratamientos-capilares` | `/servicios` y su categoría                | `gallery-04`                               |
| `services.manicura-pedicura`      | `/servicios` y su categoría                | `pedicura`                                 |
| `services.estetica-facial`        | `/servicios` y su categoría                | `tratamiento-facial`                       |
| `services.maquillaje`             | `/servicios` y su categoría                | `gallery-09` (luz de aro, B/N)             |
| `services.tratamientos-belleza`   | `/servicios` y su categoría                | `cejas-pestanas`                           |
| `gallery.01` … `gallery.09`       | Home (las 5 primeras) y `/galeria` (las 9) | Sin cambios                                |

Peluquería masculina y Barbería comparten foto: el propietario no considera necesaria otra de un cliente hombre (2026-12-14).

**Beauty Challenge (Fase 6, E-024):** cada respuesta y cada perfil del juego tiene su propio hueco
(`challenge.estilo-*`, `challenge.cambio-*`, `challenge.cabello-*`, `challenge.tiempo-*` y
`challenge.perfil-*` en `src/content/images.ts`). De momento apuntan a fotos ya entregadas. Para cambiar
una, basta con dejar la imagen nueva en `public/images/gallery/` y cambiar el `file` de su hueco.
Formato vertical 4:5 (mínimo 1200 × 1500 px). Las preguntas de colores y de manicura usan muestras de color
y no necesitan imagen.

### Procedencia

| Archivo                                                                                               | Procedencia                                          | Original (en `imagenes-originales/`, fuera de Git)   |
| ----------------------------------------------------------------------------------------------------- | ---------------------------------------------------- | ---------------------------------------------------- |
| `gallery-01`, `gallery-02`, `gallery-04`, `gallery-05`, `gallery-melena-ondas`, `clienta-gafas-salon` | Generadas con IA por el propietario                  | —                                                    |
| `gallery-06`                                                                                          | Pexels (búsqueda «beauty salon»; autor no anotado)   | `imagen1.jpg`                                        |
| `gallery-07`                                                                                          | Pexels (búsqueda «beauty salon»; autor no anotado)   | `imagen2.jpg`                                        |
| `gallery-08`                                                                                          | Pexels (búsqueda «beauty salon»; autor no anotado)   | `image3.jpg`                                         |
| `gallery-09`                                                                                          | Pexels (búsqueda «beauty salon»; autor no anotado)   | `image4.jpg`                                         |
| `salon-espacio-abierto`                                                                               | Pexels, RDNE Stock project (foto 7755169)            | `pexels-rdne-7755169.jpg`                            |
| `corte-rizos`                                                                                         | Pexels, RDNE Stock project (foto 7755209)            | `pexels-rdne-7755209.jpg`                            |
| `pedicura`                                                                                            | Pexels, José Antonio Otegui Auzmendi (foto 34930123) | `pexels-jose-antonio-otegui-auzmendi-…-34930123.jpg` |
| `tratamiento-facial`                                                                                  | Pexels, hson (foto 13899861)                         | `pexels-hson-13899861.jpg`                           |
| `cejas-pestanas`                                                                                      | Pexels, Anthony Shkraba (foto 5178007)               | `pexels-shkrabaanthony-5178007.jpg`                  |

Origen de las fotos de banco: [Pexels](https://www.pexels.com/search/beauty%20salon/), según el propietario. Las de Pexels se usan con su licencia (uso gratuito, también comercial, sin atribución obligatoria);
se anotan aquí igualmente. Las fotos de banco se exportan desde el original a WebP de 3200 px de lado mayor y calidad 92 (E-023). Las generadas con IA solo existen a 1456×1088: para verlas en alta definición a pantalla completa conviene regenerarlas o ampliarlas en origen a 2400 px o más y sustituir el archivo **con otro nombre**.

**Recomendaciones para las siguientes:**

- **Formato vertical.** Las primeras llegaron en 1456×1088 (apaisadas) y la web las recorta a 4:5. Con `focus` en `src/content/images.ts` se elige qué parte se conserva, pero una imagen generada ya en vertical (por ejemplo 1200×1500) aprovecha toda la resolución, sobre todo en el hero.
- **Sin marcas ajenas.** Evita ropa o productos con logotipos visibles (`clienta-gafas-salon`, en el mosaico de la Home y en la galería por decisión del propietario, muestra logotipos de Nike y Apple). El rótulo ELVOREA sí es correcto.
- **Coherencia.** Las fotografías de banco tienen otra luz y otro salón que las generadas con IA; si se quiere una estética uniforme, conviene generar escenas propias para esos huecos.

## Dirección artística común

Todas las imágenes deben parecer de la **misma sesión de fotos**, en el mismo salón.

- **Luz:** natural, lateral y suave, de media mañana. Sombras suaves, sin flash.
- **Paleta:** crema, arena, beige, piedra clara y latón cepillado; negros profundos solo en los acentos. Nada de neones ni colores saturados.
- **Espacio:** salón luminoso con **espejos en arco** (el motivo de la marca), madera clara, piedra travertino y detalles de latón.
- **Personas:** diversidad real de edades, géneros, tipos de piel y de cabello (salón unisex). Expresiones naturales, sin poses de catálogo.
- **Estilo fotográfico:** editorial de revista de belleza, fotografía analógica de 35 mm, grano fino, poca profundidad de campo.
- **Evitar:** texto, logotipos y marcas de agua; manos o dedos deformados; caras hiperretocadas o «plásticas»; estética de banco de imágenes.

**Base de estilo** (antepón este texto a cada prompt):

```
Editorial beauty photography, soft natural side light, warm neutral palette of cream, sand, beige and brushed brass, light travertine and pale oak interior with arched mirrors, 35mm film look, fine grain, shallow depth of field, authentic and calm mood, no text, no logos, no watermark —
```

## Imágenes de la Fase 1 (Home)

| Archivo (en `public/images/`) | Sección                           | Dimensiones | Aspecto | Descripción y prompt específico                                                                                                                                                                                                                                                                                                 |
| ----------------------------- | --------------------------------- | ----------- | ------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| `hero/hero-main`              | Hero de la Home (máscara en arco) | 1600×2000   | 4:5     | Imagen principal. El sujeto debe quedar centrado y en la mitad superior, porque el arco recorta las esquinas superiores. _Prompt:_ `portrait of a person with freshly styled glossy hair seen in an arched salon mirror, three-quarter view, relaxed confident expression, minimal styling, centered composition with headroom` |
| `salon/salon-interior`        | Presentación del salón            | 1200×1500   | 4:5     | _Prompt:_ `interior of a refined unisex beauty salon, row of arched mirrors over pale oak vanities, cream leather chairs, brass details, plants, morning light, empty and tidy`                                                                                                                                                 |
| `salon/salon-detail`          | Carta de servicios (escritorio)   | 1200×1200   | 1:1     | _Prompt:_ `still life of professional hair tools on a travertine counter, scissors, comb, brush and amber glass bottles, top-down three-quarter angle, soft shadows`                                                                                                                                                            |
| `beauty/beauty-club`          | Beauty Club (fondo oscuro, arco)  | 1200×1500   | 4:5     | Más oscura y cálida que el resto, para el fondo negro. _Prompt:_ `the same salon at golden hour, warm low light, arched mirror reflecting soft lamps, intimate exclusive atmosphere, darker tones`                                                                                                                              |
| `beauty/beauty-advisor`       | Beauty Advisor                    | 1200×1200   | 1:1     | _Prompt:_ `consultation table with hair color swatches, fabric texture samples and skincare bottles, notebook, hands of a stylist pointing at a swatch, natural light`                                                                                                                                                          |
| `team/team-lucia-ferrer`      | Equipo (arco)                     | 1200×1500   | 4:5     | Colorista, unos 35 años. _Prompt:_ `portrait of a female hair colorist in her mid thirties, warm smile, wearing a sand linen apron, standing in front of an arched mirror`                                                                                                                                                      |
| `team/team-marco-alonso`      | Equipo (arco)                     | 1200×1500   | 4:5     | Barbero, unos 30 años. _Prompt:_ `portrait of a male barber around thirty with a well groomed beard, black apron, calm expression, salon background softly blurred`                                                                                                                                                             |
| `team/team-dani-ruiz`         | Equipo (arco)                     | 1200×1500   | 4:5     | Estilista de presencia andrógina, unos 28 años. _Prompt:_ `portrait of an androgynous hairstylist in their late twenties with a modern textured haircut, cream shirt, friendly expression`                                                                                                                                      |
| `team/team-ines-navarro`      | Equipo (arco)                     | 1200×1500   | 4:5     | Esteticista y maquilladora, unos 40 años. _Prompt:_ `portrait of a female esthetician and makeup artist around forty, natural makeup, beige uniform, soft smile, holding a makeup brush`                                                                                                                                        |
| `team/team-sara-molina`       | Equipo (arco)                     | 1200×1500   | 4:5     | Manicurista, unos 26 años. _Prompt:_ `portrait of a young female nail technician in her mid twenties, neat nude manicure visible, sand apron, warm expression`                                                                                                                                                                  |
| `gallery/gallery-01`          | Galería (pieza grande)            | 1200×1500   | 4:5     | _Prompt:_ `back view of a soft wavy bob haircut, glossy healthy hair, warm brunette tone`                                                                                                                                                                                                                                       |
| `gallery/gallery-02`          | Galería                           | 1200×1200   | 1:1     | _Prompt:_ `close up of a men's skin fade haircut with a neatly sculpted beard, side profile`                                                                                                                                                                                                                                    |
| `gallery/gallery-03`          | Galería                           | 1200×1200   | 1:1     | _Prompt:_ `close up of hands with almond shaped nails in sand-colored gel polish resting on travertine`                                                                                                                                                                                                                         |
| `gallery/gallery-04`          | Galería                           | 1800×1200   | 3:2     | _Prompt:_ `long hair with a copper balayage, flowing waves, seen from behind and slightly to the side`                                                                                                                                                                                                                          |
| `gallery/gallery-05`          | Galería                           | 1200×1500   | 4:5     | _Prompt:_ `elegant low bun updo for a wedding guest, small pearl pins, nape view`                                                                                                                                                                                                                                               |

## Imágenes de la Fase 2 (portadas de categoría de servicio)

Todas en 1200×1500 (4:5), en `public/images/services/`.

| Archivo                          | Prompt específico                                                               |
| -------------------------------- | ------------------------------------------------------------------------------- |
| `service-peluqueria-femenina`    | `stylist cutting a shoulder-length bob with scissors, hands and hair in focus`  |
| `service-peluqueria-masculina`   | `men's haircut with textured crop being finished with a comb`                   |
| `service-coloracion`             | `colorist painting balayage on hair sections with a brush, foil-free technique` |
| `service-tratamientos-capilares` | `scalp massage during a hair treatment at a backwash basin, relaxed client`     |
| `service-barberia`               | `classic straight razor shave with hot towel, barber's hands, warm light`       |
| `service-manicura-pedicura`      | `manicure in progress, nude polish, tools neatly arranged on a linen cloth`     |
| `service-estetica-facial`        | `facial treatment with a cream mask, client lying peacefully, soft towel`       |
| `service-maquillaje`             | `makeup artist applying natural evening makeup, brush on cheekbone`             |
| `service-tratamientos-belleza`   | `lash lift in progress, close up of curled natural lashes, clean aesthetic`     |

## Imágenes de la Fase 2 (galería completa)

En `public/images/gallery/`. Se suman a `gallery-01`–`gallery-05` (Home). La página de galería avisa de que son imágenes creadas para la demo, no trabajos reales.

| Archivo      | Categoría        | Dimensiones | Relación | Prompt específico                                                                                              |
| ------------ | ---------------- | ----------- | -------- | -------------------------------------------------------------------------------------------------------------- |
| `gallery-06` | Coloraciones     | 1200×1500   | 4:5      | `cool icy blonde long hair with a soft blended darker root, seen from behind`                                  |
| `gallery-07` | Peinados         | 1200×1500   | 4:5      | `classic finger waves hairstyle for an evening event, side profile, glossy finish`                             |
| `gallery-08` | Uñas             | 1200×1200   | 1:1      | `close up of short almond nails with a refined french manicure, hand resting on linen`                         |
| `gallery-09` | Tratamientos     | 1200×1500   | 4:5      | `very glossy healthy dark hair after a hydration treatment, light reflecting along the lengths`                |
| `gallery-10` | Tratamientos     | 1200×1200   | 1:1      | `extreme close up of natural lashes after a lash lift, eye closed, clean skin, no mascara`                     |
| `gallery-11` | Transformaciones | 1800×1200   | 3:2      | `before and after diptych, same person: long straight hair on the left, short textured pixie cut on the right` |
| `gallery-12` | Transformaciones | 1800×1200   | 3:2      | `before and after diptych, same person: dark brown hair on the left, honey balayage on the right`              |

## Carpetas reservadas para fases posteriores

- `hair/`, `nails/` y más imágenes de `beauty/`: preguntas visuales del **Beauty Challenge** (Fase 6). Se documentarán al diseñar el juego.
- `branding/`: logotipo definitivo. La imagen para redes sociales ya existe: `branding/og-elvorea.jpg` (1200×630, recorte de `gallery/gallery-melena-ondas`, foto del hero; E-031). Mientras no exista el logotipo, la web usa un logotipo tipográfico y el favicon provisional `src/app/icon.svg`.
