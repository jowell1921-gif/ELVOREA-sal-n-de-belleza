// Genera src/generated/image-manifest.json con las imágenes que existen en public/images/ (E-007).
// Clave: ruta sin extensión ("hero/hero-main"). Valor: URL pública con la extensión real y, si se
// pueden leer de la cabecera del archivo, sus dimensiones reales (para pedir al optimizador una
// versión lo bastante grande cuando la foto se recorta para cubrir su hueco, E-023).
// Se ejecuta antes de dev, build, test y typecheck: copiar una imagen nueva no requiere tocar código.
import { mkdir, open, readdir, writeFile } from "node:fs/promises";
import path from "node:path";
import { fileURLToPath } from "node:url";

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..");
const imagesDir = path.join(root, "public", "images");
const outputFile = path.join(root, "src", "generated", "image-manifest.json");

// Orden de preferencia si existen varios formatos del mismo archivo.
const EXTENSIONS = [".avif", ".webp", ".jpg", ".jpeg", ".png"];

async function listFiles(dir) {
  const entries = await readdir(dir, { withFileTypes: true }).catch(() => []);
  const nested = await Promise.all(
    entries.map((entry) => {
      const fullPath = path.join(dir, entry.name);
      return entry.isDirectory() ? listFiles(fullPath) : [fullPath];
    }),
  );
  return nested.flat();
}

/**
 * Ancho y alto leídos de la cabecera (WebP, PNG o JPEG), sin dependencias. null si no se reconoce
 * el formato (p. ej. AVIF): la web usa entonces solo el tamaño del hueco.
 */
async function readDimensions(file) {
  const handle = await open(file, "r");
  try {
    const { buffer, bytesRead } = await handle.read(Buffer.alloc(256 * 1024), 0, 256 * 1024, 0);
    const b = buffer.subarray(0, bytesRead);
    if (b.toString("ascii", 0, 4) === "RIFF" && b.toString("ascii", 8, 12) === "WEBP") {
      const chunk = b.toString("ascii", 12, 16);
      if (chunk === "VP8X")
        return { width: 1 + b.readUIntLE(24, 3), height: 1 + b.readUIntLE(27, 3) };
      if (chunk === "VP8 ")
        return { width: b.readUInt16LE(26) & 0x3fff, height: b.readUInt16LE(28) & 0x3fff };
      if (chunk === "VP8L") {
        const bits = b.readUInt32LE(21);
        return { width: 1 + (bits & 0x3fff), height: 1 + ((bits >> 14) & 0x3fff) };
      }
    }
    if (b.readUInt32BE(0) === 0x89504e47)
      return { width: b.readUInt32BE(16), height: b.readUInt32BE(20) };
    if (b[0] === 0xff && b[1] === 0xd8) {
      // JPEG: se recorren los segmentos hasta el SOF (inicio de imagen), que lleva alto y ancho.
      let offset = 2;
      while (offset + 9 < b.length) {
        if (b[offset] !== 0xff) return null;
        const marker = b[offset + 1];
        const length = b.readUInt16BE(offset + 2);
        const isSof = marker >= 0xc0 && marker <= 0xcf && ![0xc4, 0xc8, 0xcc].includes(marker);
        if (isSof) return { width: b.readUInt16BE(offset + 7), height: b.readUInt16BE(offset + 5) };
        offset += 2 + length;
      }
    }
    return null;
  } finally {
    await handle.close();
  }
}

const manifest = {};
for (const file of await listFiles(imagesDir)) {
  const extension = path.extname(file).toLowerCase();
  if (!EXTENSIONS.includes(extension)) continue;
  const relative = path.relative(imagesDir, file).split(path.sep).join("/");
  const key = relative.slice(0, -extension.length);
  const current = manifest[key];
  const isPreferred =
    !current || EXTENSIONS.indexOf(extension) < EXTENSIONS.indexOf(path.extname(current.src));
  if (isPreferred) {
    const dimensions = await readDimensions(file);
    manifest[key] = { src: `/images/${relative}`, ...dimensions };
  }
}

const sorted = Object.fromEntries(Object.entries(manifest).sort(([a], [b]) => a.localeCompare(b)));
await mkdir(path.dirname(outputFile), { recursive: true });
await writeFile(outputFile, `${JSON.stringify(sorted, null, 2)}\n`);
console.log(`Manifiesto de imágenes: ${Object.keys(sorted).length} archivo(s) disponible(s).`);
