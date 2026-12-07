-- DropIndex
DROP INDEX "customers_authUserId_key";

-- AlterTable
ALTER TABLE "customers" DROP COLUMN "authUserId";

-- CreateTable
CREATE TABLE "customer_login_codes" (
    "id" UUID NOT NULL,
    "email" TEXT NOT NULL,
    "codeHash" TEXT NOT NULL,
    "expiresAt" TIMESTAMPTZ(3) NOT NULL,
    "attempts" INTEGER NOT NULL DEFAULT 0,
    "consumedAt" TIMESTAMPTZ(3),
    "createdAt" TIMESTAMPTZ(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "customer_login_codes_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "customer_sessions" (
    "id" UUID NOT NULL,
    "tokenHash" TEXT NOT NULL,
    "email" TEXT NOT NULL,
    "expiresAt" TIMESTAMPTZ(3) NOT NULL,
    "createdAt" TIMESTAMPTZ(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "lastSeenAt" TIMESTAMPTZ(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "customer_sessions_pkey" PRIMARY KEY ("id")
);

-- CreateIndex
CREATE INDEX "customer_login_codes_email_createdAt_idx" ON "customer_login_codes"("email", "createdAt");

-- CreateIndex
CREATE UNIQUE INDEX "customer_sessions_tokenHash_key" ON "customer_sessions"("tokenHash");

-- CreateIndex
CREATE INDEX "customer_sessions_email_idx" ON "customer_sessions"("email");


-- ─── Integridad (E-016) ──────────────────────────────────────────────────────────────────────
ALTER TABLE "customer_login_codes" ADD CONSTRAINT "customer_login_codes_valid"
  CHECK (position('@' in "email") > 1 AND "email" = lower("email")
         AND "codeHash" ~ '^[0-9a-f]{64}$' AND "attempts" >= 0 AND "expiresAt" > "createdAt");
ALTER TABLE "customer_sessions" ADD CONSTRAINT "customer_sessions_valid"
  CHECK (position('@' in "email") > 1 AND "email" = lower("email")
         AND "tokenHash" ~ '^[0-9a-f]{64}$' AND "expiresAt" > "createdAt");

-- Una misma persona no puede tener dos citas activas que se solapen (aunque sean con distintos
-- profesionales): evita reservas duplicadas por error o por abuso.
ALTER TABLE "appointments"
  ADD CONSTRAINT "appointments_customer_no_overlap"
  EXCLUDE USING gist (
    "customerId" WITH =,
    tstzrange("startsAt", "endsAt", '[)') WITH &&
  ) WHERE ("status" IN ('PENDING', 'CONFIRMED'));

-- ─── Seguridad en Supabase ───────────────────────────────────────────────────────────────────
-- Los permisos por defecto ya se retiraron en «constraints_and_security»; RLS se activa por tabla.
ALTER TABLE "customer_login_codes" ENABLE ROW LEVEL SECURITY;
ALTER TABLE "customer_sessions" ENABLE ROW LEVEL SECURITY;
