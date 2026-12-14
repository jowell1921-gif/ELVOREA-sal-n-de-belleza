import { timingSafeEqual } from "node:crypto";

import type { Mailer } from "@/lib/server/mailer";
import type { ErrorContext } from "@/lib/server/observability";
import { secondsUntil, type RateLimiter } from "@/lib/server/rate-limit";
import type { CaptchaVerifier } from "@/lib/server/turnstile";

import {
  LOGIN_CODE_TTL_MINUTES,
  requestCodeBodySchema,
  verifyCodeBodySchema,
  type CustomerSessionView,
  type RequestCodeStatus,
  type VerifyCodeStatus,
} from "./customer-auth-api";
import { buildLoginCodeEmail } from "./customer-auth-email";
import type { CustomerAuthRepository } from "./customer-auth-repository";

/** Espera mínima entre dos códigos para el mismo correo. */
export const CODE_RESEND_COOLDOWN_SECONDS = 60;
/** Intentos con un mismo código antes de anularlo. */
export const MAX_CODE_ATTEMPTS = 5;
/** Duración de la sesión del cliente. */
export const CUSTOMER_SESSION_DAYS = 30;

export interface CustomerAuthDeps {
  repository: CustomerAuthRepository;
  mailer: Mailer;
  /** Turnstile en la web; null en la app nativa (sin captcha, con límites más estrictos, D1). */
  captcha: CaptchaVerifier | null;
  /** Límites de petición de códigos por IP y por correo, y de verificaciones por IP. */
  codeIpRateLimiter: RateLimiter;
  codeEmailRateLimiter: RateLimiter;
  verifyIpRateLimiter: RateLimiter;
  /** HMAC con un secreto del servidor: un código de 6 cifras sin secreto se adivinaría al instante. */
  hmac: (value: string) => string;
  sha256: (value: string) => string;
  hashIp: (ip: string) => string;
  randomCode: () => string;
  randomToken: () => string;
  reportError: (error: unknown, context?: ErrorContext) => void;
  now?: () => Date;
}

interface Result<S> {
  status: S;
  retryAfter?: number;
}

function sameHash(a: string, b: string): boolean {
  const left = Buffer.from(a, "hex");
  const right = Buffer.from(b, "hex");
  return left.length === right.length && timingSafeEqual(left, right);
}

/**
 * Acceso de clientes sin contraseña (E-016).
 *
 * Pedir código: validar → campo trampa → límites → Turnstile → espera entre envíos → anular los
 * códigos anteriores y guardar la huella del nuevo → enviarlo por correo.
 *
 * Verificar: límite por IP → código vigente → comparar en tiempo constante → si falla, sumar un
 * intento (al quinto el código deja de valer) → si acierta, usarlo una sola vez y abrir una sesión.
 * La sesión es un token aleatorio en una cookie HttpOnly; en la base de datos solo está su SHA-256.
 */
export function createCustomerAuthService(deps: CustomerAuthDeps) {
  const now = deps.now ?? (() => new Date());
  const codeHash = (email: string, code: string) => deps.hmac(`login-code:${email}:${code}`);

  return {
    async requestCode({
      body,
      ip,
    }: {
      body: unknown;
      ip: string | null;
    }): Promise<Result<RequestCodeStatus>> {
      const parsed = requestCodeBodySchema.safeParse(body);
      if (!parsed.success) return { status: "invalid" };
      const { email, turnstileToken, website } = parsed.data;
      if (deps.captcha && !turnstileToken) return { status: "invalid" };
      if (website) return { status: "sent" };

      const limits = await Promise.all([
        deps.codeIpRateLimiter.limit(ip ? deps.hashIp(ip) : "unknown"),
        deps.codeEmailRateLimiter.limit(deps.sha256(email)),
      ]);
      const blocked = limits.find((limit) => !limit.success);
      if (blocked) {
        return { status: "rateLimited", retryAfter: secondsUntil(blocked.reset, now().getTime()) };
      }

      if (deps.captcha && !(await deps.captcha.verify(turnstileToken ?? "", ip))) {
        return { status: "verificationFailed" };
      }

      try {
        const last = await deps.repository.lastCodeCreatedAt(email);
        const elapsed = last ? (now().getTime() - last.getTime()) / 1000 : Infinity;
        if (elapsed < CODE_RESEND_COOLDOWN_SECONDS) {
          return {
            status: "rateLimited",
            retryAfter: Math.ceil(CODE_RESEND_COOLDOWN_SECONDS - elapsed),
          };
        }

        const code = deps.randomCode();
        await deps.repository.replaceCode({
          email,
          codeHash: codeHash(email, code),
          expiresAt: new Date(now().getTime() + LOGIN_CODE_TTL_MINUTES * 60_000),
        });
        await deps.mailer.send({ to: email, ...buildLoginCodeEmail(code) });
        return { status: "sent" };
      } catch (error) {
        deps.reportError(error, { step: "customerAuth.requestCode" });
        return { status: "error" };
      }
    },

    async verifyCode({
      body,
      ip,
    }: {
      body: unknown;
      ip: string | null;
    }): Promise<Result<VerifyCodeStatus> & { session?: { token: string; expiresAt: Date } }> {
      const parsed = verifyCodeBodySchema.safeParse(body);
      if (!parsed.success) return { status: "invalid" };
      const { email, code } = parsed.data;

      const limit = await deps.verifyIpRateLimiter.limit(ip ? deps.hashIp(ip) : "unknown");
      if (!limit.success) {
        return { status: "rateLimited", retryAfter: secondsUntil(limit.reset, now().getTime()) };
      }

      try {
        const stored = await deps.repository.findActiveCode(email, now());
        if (!stored || stored.attempts >= MAX_CODE_ATTEMPTS) return { status: "expired" };

        if (!sameHash(stored.codeHash, codeHash(email, code))) {
          await deps.repository.incrementAttempts(stored.id);
          return { status: stored.attempts + 1 >= MAX_CODE_ATTEMPTS ? "expired" : "wrongCode" };
        }
        if (!(await deps.repository.consumeCode(stored.id, now()))) return { status: "expired" };

        const token = deps.randomToken();
        const expiresAt = new Date(now().getTime() + CUSTOMER_SESSION_DAYS * 86_400_000);
        await deps.repository.createSession({ email, tokenHash: deps.sha256(token), expiresAt });
        return { status: "verified", session: { token, expiresAt } };
      } catch (error) {
        deps.reportError(error, { step: "customerAuth.verifyCode" });
        return { status: "error" };
      }
    },

    /** Correo verificado de la sesión, o `null` si el token no existe o ha caducado. */
    async getSessionEmail(token: string | undefined): Promise<string | null> {
      if (!token || token.length > 200) return null;
      const session = await deps.repository.findSession(deps.sha256(token), now());
      return session?.email ?? null;
    },

    async describeSession(token: string | undefined): Promise<CustomerSessionView> {
      const email = await this.getSessionEmail(token);
      if (!email) return { authenticated: false };
      return {
        authenticated: true,
        email,
        profile: await deps.repository.findCustomerProfile(email),
      };
    },

    async signOut(token: string | undefined): Promise<void> {
      if (token && token.length <= 200) await deps.repository.deleteSession(deps.sha256(token));
    },
  };
}

export type CustomerAuthService = ReturnType<typeof createCustomerAuthService>;
