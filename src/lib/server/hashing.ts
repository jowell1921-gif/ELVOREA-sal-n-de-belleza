import { createHash, createHmac } from "node:crypto";

/** SHA-256 en hexadecimal. */
export function sha256(value: string): string {
  return createHash("sha256").update(value).digest("hex");
}

/**
 * Huella de una IP (o de otro identificador) con HMAC-SHA256 y un secreto del servidor. Permite
 * comparar orígenes (límites de peticiones, prueba del consentimiento) sin guardar el dato en claro
 * ni poder revertirlo sin el secreto.
 */
export function hashIp(value: string, secret: string): string {
  return createHmac("sha256", secret).update(value).digest("hex");
}
