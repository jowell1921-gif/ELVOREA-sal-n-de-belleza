import type { ErrorContext } from "@/lib/server/observability";
import { getClientIp, isAllowedOrigin, readJsonBody } from "@/lib/server/request";

import { CONTACT_MAX_BODY_BYTES, type ContactResponseStatus } from "./contact-api";
import type { ContactService } from "./contact-service";

const HTTP_STATUS: Record<ContactResponseStatus, number> = {
  success: 201,
  invalid: 400,
  verificationFailed: 403,
  rateLimited: 429,
  error: 500,
};

function json(status: ContactResponseStatus, headers: Record<string, string> = {}): Response {
  return Response.json(
    { status },
    { status: HTTP_STATUS[status], headers: { "Cache-Control": "no-store", ...headers } },
  );
}

/**
 * Manejador de `POST /api/contact`: controles de transporte (origen, tipo y tamaño del cuerpo, IP)
 * y traducción del resultado del servicio a una respuesta. Sin lógica de negocio. Las respuestas
 * solo contienen un estado: nunca detalles internos.
 */
export function createContactHandler(options: {
  getService: () => ContactService;
  siteUrl: string;
  reportError: (error: unknown, context?: ErrorContext) => void;
}) {
  return async function POST(request: Request): Promise<Response> {
    if (!isAllowedOrigin(request.headers, options.siteUrl, request.url)) {
      return json("verificationFailed");
    }
    if (!request.headers.get("content-type")?.toLowerCase().startsWith("application/json")) {
      return json("invalid");
    }
    const body = await readJsonBody(request, CONTACT_MAX_BODY_BYTES);
    if (body === undefined) return json("invalid");

    try {
      const result = await options.getService().submit({ body, ip: getClientIp(request.headers) });
      return json(
        result.status,
        result.retryAfter ? { "Retry-After": String(result.retryAfter) } : {},
      );
    } catch (error) {
      options.reportError(error, { step: "contact.handler" });
      return json("error");
    }
  };
}
