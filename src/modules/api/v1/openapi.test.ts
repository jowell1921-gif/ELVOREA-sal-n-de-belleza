import { existsSync, readFileSync } from "node:fs";
import { join } from "node:path";

import { describe, expect, it } from "vitest";

import { API_ERRORS } from "../errors";
import { buildErrorGuide, buildOpenApiDocument, operations } from "./openapi";

const root = process.cwd();
const read = (path: string) => readFileSync(join(root, path), "utf8");

describe("contrato de la API v1", () => {
  it("docs/api/openapi.json y la guía de errores coinciden con el código (npm run docs:api)", () => {
    expect(read("docs/api/openapi.json")).toBe(
      `${JSON.stringify(buildOpenApiDocument(), null, 2)}\n`,
    );
    expect(read("docs/flutter/errores.md")).toBe(buildErrorGuide());
  });

  it("los operationId son únicos y cada operación tiene su ruta de Next", () => {
    const ids = operations.map((operation) => operation.id);
    expect(new Set(ids).size).toBe(ids.length);
    for (const operation of operations) {
      const file = join(root, "src/app/api/v1", operation.path.replace("{id}", "[id]"), "route.ts");
      expect(existsSync(file), file).toBe(true);
      expect(readFileSync(file, "utf8")).toContain(
        `export const ${operation.method.toUpperCase()} =`,
      );
    }
  });

  it("solo documenta códigos de error del catálogo y estados coherentes", () => {
    for (const operation of operations) {
      for (const code of operation.errors) expect(API_ERRORS).toHaveProperty(code);
      expect(operation.success.status).toBeLessThan(300);
    }
  });
});
