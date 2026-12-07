import { hasSameOrigin, isJsonRequest, jsonResponse } from "@/lib/server/http";
import type { ErrorContext } from "@/lib/server/observability";
import { getClientIp, isAllowedOrigin, readJsonBody } from "@/lib/server/request";

import { CUSTOMER_AUTH_MAX_BODY_BYTES } from "./customer-auth-api";
import type { CustomerAuthService } from "./customer-auth-service";
import { clearSessionCookie, readSessionToken, serializeSessionCookie } from "./session-cookie";

const STATUS_CODES: Record<string, number> = {
  sent: 200,
  verified: 200,
  invalid: 400,
  wrongCode: 400,
  expired: 410,
  verificationFailed: 403,
  rateLimited: 429,
  error: 500,
};

function statusResponse(status: string, retryAfter?: number, extra: Record<string, string> = {}) {
  return jsonResponse({ status }, STATUS_CODES[status] ?? 500, {
    ...(retryAfter ? { "Retry-After": String(retryAfter) } : {}),
    ...extra,
  });
}

/** Manejadores HTTP del acceso de clientes: solo transporte; las reglas están en el servicio. */
export function createCustomerAuthHandlers(options: {
  getService: () => CustomerAuthService;
  siteUrl: string;
  reportError: (error: unknown, context?: ErrorContext) => void;
}) {
  async function readBody(request: Request): Promise<unknown> {
    if (!isJsonRequest(request.headers)) return undefined;
    return readJsonBody(request, CUSTOMER_AUTH_MAX_BODY_BYTES);
  }

  return {
    async requestCode(request: Request): Promise<Response> {
      if (!isAllowedOrigin(request.headers, options.siteUrl, request.url)) {
        return statusResponse("verificationFailed");
      }
      const body = await readBody(request);
      if (body === undefined) return statusResponse("invalid");
      try {
        const result = await options
          .getService()
          .requestCode({ body, ip: getClientIp(request.headers) });
        return statusResponse(result.status, result.retryAfter);
      } catch (error) {
        options.reportError(error, { step: "customerAuth.requestCode.handler" });
        return statusResponse("error");
      }
    },

    async verifyCode(request: Request): Promise<Response> {
      // Abre una sesión: se exige el origen propio, como en todo lo que usa la cookie.
      if (!hasSameOrigin(request.headers, options.siteUrl, request.url)) {
        return statusResponse("invalid");
      }
      const body = await readBody(request);
      if (body === undefined) return statusResponse("invalid");
      try {
        const result = await options
          .getService()
          .verifyCode({ body, ip: getClientIp(request.headers) });
        const cookie: Record<string, string> = result.session
          ? { "Set-Cookie": serializeSessionCookie(result.session.token, result.session.expiresAt) }
          : {};
        return statusResponse(result.status, result.retryAfter, cookie);
      } catch (error) {
        options.reportError(error, { step: "customerAuth.verifyCode.handler" });
        return statusResponse("error");
      }
    },

    async session(request: Request): Promise<Response> {
      try {
        const view = await options.getService().describeSession(readSessionToken(request.headers));
        return jsonResponse(view, 200);
      } catch (error) {
        options.reportError(error, { step: "customerAuth.session.handler" });
        return jsonResponse({ authenticated: false }, 500);
      }
    },

    async signOut(request: Request): Promise<Response> {
      if (!hasSameOrigin(request.headers, options.siteUrl, request.url)) {
        return statusResponse("invalid");
      }
      try {
        await options.getService().signOut(readSessionToken(request.headers));
      } catch (error) {
        options.reportError(error, { step: "customerAuth.signOut.handler" });
      }
      return jsonResponse({ status: "signedOut" }, 200, { "Set-Cookie": clearSessionCookie() });
    },
  };
}
