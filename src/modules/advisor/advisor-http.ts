import type { ErrorContext } from "@/lib/server/observability";
import { getClientIp, isAllowedOrigin, readJsonBody } from "@/lib/server/request";

import { ADVISOR_MAX_BODY_BYTES, type AdvisorResponse } from "./advisor-api";
import type { AdvisorService } from "./advisor-service";

const HTTP_STATUS: Record<AdvisorResponse["status"], number> = {
  success: 200,
  invalid: 400,
  forbidden: 403,
  rateLimited: 429,
  error: 500,
};

function json(body: AdvisorResponse, headers: Record<string, string> = {}): Response {
  return Response.json(body, {
    status: HTTP_STATUS[body.status],
    headers: { "Cache-Control": "no-store", ...headers },
  });
}

/**
 * Manejador de `POST /api/advisor` (widget de la web): controles de transporte (origen, tipo y
 * tamaño del cuerpo, IP) y traducción del resultado. Sin lógica de negocio ni detalles internos.
 */
export function createAdvisorHandler(options: {
  getService: () => AdvisorService;
  siteUrl: string;
  reportError: (error: unknown, context?: ErrorContext) => void;
}) {
  return async function POST(request: Request): Promise<Response> {
    if (!isAllowedOrigin(request.headers, options.siteUrl, request.url)) {
      return json({ status: "forbidden" });
    }
    if (!request.headers.get("content-type")?.toLowerCase().startsWith("application/json")) {
      return json({ status: "invalid" });
    }
    const body = await readJsonBody(request, ADVISOR_MAX_BODY_BYTES);
    if (body === undefined) return json({ status: "invalid" });

    try {
      const result = await options.getService().ask({ body, ip: getClientIp(request.headers) });
      if (result.status === "rateLimited") {
        return json(
          { status: "rateLimited", retryAfter: result.retryAfter },
          { "Retry-After": String(result.retryAfter) },
        );
      }
      return json(result);
    } catch (error) {
      options.reportError(error, { step: "advisor.handler" });
      return json({ status: "error" });
    }
  };
}
