// Genera src/generated/image-manifest.json con las imágenes que existen en public/images/ (E-007).
// Clave: ruta sin extensión ("hero/hero-main"). Valor: URL pública con la extensión real.
// Se ejecuta antes de dev, build, test y typecheck: copiar una imagen nueva no requiere tocar código.
import { mkdir, readdir, writeFile } from "node:fs/promises";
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

const manifest = {};
for (const file of await listFiles(imagesDir)) {
  const extension = path.extname(file).toLowerCase();
  if (!EXTENSIONS.includes(extension)) continue;
  const relative = path.relative(imagesDir, file).split(path.sep).join("/");
  const key = relative.slice(0, -extension.length);
  const current = manifest[key];
  const isPreferred =
    !current || EXTENSIONS.indexOf(extension) < EXTENSIONS.indexOf(path.extname(current));
  if (isPreferred) manifest[key] = `/images/${relative}`;
}

const sorted = Object.fromEntries(Object.entries(manifest).sort(([a], [b]) => a.localeCompare(b)));
await mkdir(path.dirname(outputFile), { recursive: true });
await writeFile(outputFile, `${JSON.stringify(sorted, null, 2)}\n`);
console.log(`Manifiesto de imágenes: ${Object.keys(sorted).length} archivo(s) disponible(s).`);
