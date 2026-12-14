import "server-only";

import { randomUUID } from "node:crypto";

import type { z } from "zod";

import { isJsonRequest } from "@/lib/server/http";
import { reportError } from "@/lib/server/observability";
import { getClientIp, readJsonBody } from "@/lib/server/request";
import { getCustomerAuthService } from "@/modules/customer-auth/server";

import { API_ERRORS, ApiError } from "./errors";

/** Tamaño máximo del cuerpo JSON de cualquier petición a /api/v1. */
export const API_MAX_BODY_BYTES = 16 * 1024;

export interface ApiContext {
  request: Request;
  requestId: string;
  ip: string | null;
  /** Token de la cabecera `Authorization: Bearer`, si viene. */
  bearerToken: string | undefined;
  /** Cuerpo JSON validado con el esquema (VALIDATION_FAILED si no cumple). */
  body<S extends z.ZodType>(schema: S): Promise<z.output<S>>;
  /** Correo de la sesión verificada; UNAUTHENTICATED / SESSION_EXPIRED si no la hay. */
  requireEmail(): Promise<string>;
}

type Handler<P> = (context: ApiContext, params: P) => Promise<Response>;

/** Respuesta de éxito. `cache: "public"` solo para datos públicos (catálogo, salón, galería). */
export function apiJson(
  data: unknown,
  { status = 200, cache = "private" }: { status?: number; cache?: "public" | "private" } = {},
): Response {
  return Response.json(data, {
    status,
    headers: {
      "Cache-Control": cache === "public" ? "public, max-age=60, s-maxage=300" : "no-store",
    },
  });
}

export function apiNoContent(): Response {
  return new Response(null, { status: 204, headers: { "Cache-Control": "no-store" } });
}

/** Convierte los fallos de Zod en VALIDATION_FAILED con la lista de campos. */
export function validationError(error: z.ZodError): ApiError {
  return new ApiError("VALIDATION_FAILED", "Hay campos no válidos.", {
    issues: error.issues.map((issue) => ({ path: issue.path.join("."), message: issue.message })),
  });
}

export function parseOrThrow<S extends z.ZodType>(schema: S, value: unknown): z.output<S> {
  const parsed = schema.safeParse(value);
  if (!parsed.success) throw validationError(parsed.error);
  return parsed.data;
}

function errorResponse(error: ApiError, requestId: string): Response {
  return Response.json(
    {
      error: {
        code: error.code,
        message: error.message,
        ...(error.details ? { details: error.details } : {}),
        requestId,
      },
    },
    {
      status: API_ERRORS[error.code].status,
      headers: {
        "Cache-Control": "no-store",
        ...(error.retryAfter ? { "Retry-After": String(error.retryAfter) } : {}),
      },
    },
  );
}

function readBearer(headers: Headers): string | undefined {
  const match = /^Bearer\s+(\S{1,200})$/i.exec(headers.get("authorization") ?? "");
  return match?.[1];
}

/**
 * Envoltorio de cada ruta de /api/v1: identificador de petición (`X-Request-Id`), lectura del token
 * Bearer, cuerpo JSON con límite, validación y formato único de errores. Sin cookies: la app nativa
 * se identifica solo con el token, así que no hay CSRF que proteger.
 */
export function apiRoute<P = Record<string, never>>(handler: Handler<P>) {
  return async (request: Request, route?: { params: Promise<P> }): Promise<Response> => {
    const requestId = randomUUID();
    const bearerToken = readBearer(request.headers);
    const context: ApiContext = {
      request,
      requestId,
      ip: getClientIp(request.headers),
      bearerToken,
      async body(schema) {
        if (!isJsonRequest(request.headers)) {
          throw new ApiError("INVALID_JSON", "Se esperaba Content-Type: application/json.");
        }
        const raw = await readJsonBody(request, API_MAX_BODY_BYTES);
        if (raw === undefined) throw new ApiError("INVALID_JSON", "El cuerpo no es JSON válido.");
        return parseOrThrow(schema, raw);
      },
      async requireEmail() {
        if (!bearerToken) throw new ApiError("UNAUTHENTICATED", "Falta el token de sesión.");
        const email = await getCustomerAuthService("app").getSessionEmail(bearerToken);
        if (!email) throw new ApiError("SESSION_EXPIRED", "La sesión no es válida o ha caducado.");
        return email;
      },
    };

    let response: Response;
    try {
      const params = route ? await route.params : ({} as P);
      response = await handler(context, params);
    } catch (error) {
      if (error instanceof ApiError) {
        response = errorResponse(error, requestId);
      } else {
        reportError(error, { step: "api.v1", requestId });
        response = errorResponse(
          new ApiError("INTERNAL_ERROR", "Error inesperado del servidor."),
          requestId,
        );
      }
    }
    response.headers.set("X-Request-Id", requestId);
    return response;
  };
}

/** Traduce el `retryAfter` de un servicio a RATE_LIMITED. */
export function rateLimited(retryAfter?: number): ApiError {
  return new ApiError(
    "RATE_LIMITED",
    "Demasiadas peticiones seguidas.",
    undefined,
    retryAfter ?? 60,
  );
}
