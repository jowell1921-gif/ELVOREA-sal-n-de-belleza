import { readFileSync } from "node:fs";
import { join } from "node:path";

import type { APIRequestContext } from "@playwright/test";

import Ajv2020, { type ValidateFunction } from "ajv/dist/2020";
import addFormats from "ajv-formats";

/**
 * Cliente de la API v1 **independiente de la aplicación**, como lo será la app Flutter (E-020): solo
 * conoce el contrato publicado (`docs/api/openapi.json`) y HTTP; no importa ningún módulo del
 * servidor. Cada llamada se busca por su `operationId`, valida lo que envía y valida lo que recibe
 * (estado documentado, cuerpo y formato de error) contra los esquemas del contrato.
 */
const CONTRACT = join(process.cwd(), "docs", "api", "openapi.json");

interface OperationDefinition {
  operationId: string;
  security?: unknown[];
  requestBody?: unknown;
  responses: Record<string, { content?: unknown }>;
}

export interface CallOptions {
  path?: Record<string, string>;
  query?: Record<string, string | number>;
  body?: unknown;
  token?: string;
  headers?: Record<string, string>;
  /** Para pruebas negativas: enviar un cuerpo que el contrato no permite. */
  skipRequestValidation?: boolean;
}

// El cuerpo ya se ha validado contra el contrato; las pruebas lo leen como JSON libre.
// eslint-disable-next-line @typescript-eslint/no-explicit-any
export interface CallResult<T = any> {
  status: number;
  body: T;
  headers: Record<string, string>;
}

export interface Exchange {
  operationId: string;
  method: string;
  url: string;
  authenticated: boolean;
  requestBody: unknown;
  status: number;
  responseBody: unknown;
}

const pointer = (...parts: string[]) =>
  parts.map((part) => part.replace(/~/g, "~0").replace(/\//g, "~1")).join("/");

export function createApiClient(request: APIRequestContext, clientIp: string) {
  const spec = JSON.parse(readFileSync(CONTRACT, "utf8")) as {
    servers: { url: string }[];
    paths: Record<string, Record<string, OperationDefinition>>;
  };
  const ajv = new Ajv2020({ strict: false, allErrors: true });
  addFormats(ajv);
  ajv.addSchema(spec, "openapi");

  const operations = new Map<string, { method: string; path: string; def: OperationDefinition }>();
  for (const [path, item] of Object.entries(spec.paths)) {
    for (const [method, def] of Object.entries(item)) {
      operations.set(def.operationId, { method, path, def });
    }
  }

  const validators = new Map<string, ValidateFunction>();
  function validate(ref: string, value: unknown, label: string) {
    let check = validators.get(ref);
    if (!check) {
      check = ajv.compile({ $ref: `openapi#/${ref}` });
      validators.set(ref, check);
    }
    if (!check(value)) {
      const problems = (check.errors ?? []).map((e) => `${e.instancePath} ${e.message}`).join("; ");
      throw new Error(`${label} no cumple el contrato: ${problems}\n${JSON.stringify(value)}`);
    }
  }

  const exchanges: Exchange[] = [];

  async function call(operationId: string, options: CallOptions = {}): Promise<CallResult> {
    const operation = operations.get(operationId);
    if (!operation) throw new Error(`Operación desconocida: ${operationId}`);
    const { method, path, def } = operation;
    const base = pointer("paths", path, method);

    if (options.body !== undefined && !options.skipRequestValidation) {
      if (!def.requestBody) throw new Error(`${operationId} no admite cuerpo`);
      validate(
        `${base}/${pointer("requestBody", "content", "application/json", "schema")}`,
        options.body,
        `Petición de ${operationId}`,
      );
    }

    let url = spec.servers[0]!.url + path;
    for (const [name, value] of Object.entries(options.path ?? {})) {
      url = url.replace(`{${name}}`, encodeURIComponent(value));
    }
    const query = new URLSearchParams(
      Object.entries(options.query ?? {}).map(([k, v]) => [k, String(v)]),
    ).toString();
    if (query) url += `?${query}`;

    const response = await request.fetch(url, {
      method: method.toUpperCase(),
      headers: {
        // IP propia de la prueba: sus límites no se mezclan con los de otras pruebas.
        "X-Forwarded-For": clientIp,
        ...(options.body !== undefined ? { "Content-Type": "application/json" } : {}),
        ...(options.token ? { Authorization: `Bearer ${options.token}` } : {}),
        ...options.headers,
      },
      ...(options.body !== undefined ? { data: JSON.stringify(options.body) } : {}),
    });

    const status = response.status();
    const text = await response.text();
    const body: unknown = text ? JSON.parse(text) : null;
    const headers = response.headers();

    const documented = def.responses[String(status)];
    if (!documented) {
      throw new Error(`${operationId} respondió ${status}, que no está en el contrato: ${text}`);
    }
    if (!headers["x-request-id"]) throw new Error(`${operationId} sin X-Request-Id`);
    if (documented.content) {
      validate(
        `${base}/${pointer("responses", String(status), "content", "application/json", "schema")}`,
        body,
        `Respuesta ${status} de ${operationId}`,
      );
    } else if (body !== null) {
      throw new Error(`${operationId} (${status}) no debería devolver cuerpo`);
    }

    exchanges.push({
      operationId,
      method: method.toUpperCase(),
      url,
      authenticated: !!options.token,
      requestBody: options.body,
      status,
      responseBody: body,
    });
    return { status, body, headers };
  }

  return { call, exchanges, operationIds: [...operations.keys()] };
}
