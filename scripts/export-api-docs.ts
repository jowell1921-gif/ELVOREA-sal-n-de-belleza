import { writeFileSync } from "node:fs";
import { resolve } from "node:path";

import { buildErrorGuide, buildOpenApiDocument } from "../src/modules/api/v1/openapi";

/**
 * Escribe el contrato de la API v1 (`docs/api/openapi.json`) y la guía de errores de la app
 * (`docs/flutter/errores.md`) a partir del código: `npm run docs:api`. Una prueba comprueba que los
 * archivos guardados coinciden con lo que genera el código.
 */
export const API_DOC_FILES = {
  openapi: resolve(import.meta.dirname, "../docs/api/openapi.json"),
  errors: resolve(import.meta.dirname, "../docs/flutter/errores.md"),
};

export const serializeOpenApi = () => `${JSON.stringify(buildOpenApiDocument(), null, 2)}\n`;

if (process.argv[1] && resolve(process.argv[1]) === resolve(import.meta.filename)) {
  writeFileSync(API_DOC_FILES.openapi, serializeOpenApi());
  writeFileSync(API_DOC_FILES.errors, buildErrorGuide());
  console.log("Contrato y guía de errores actualizados.");
}
