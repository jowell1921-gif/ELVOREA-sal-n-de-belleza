-- AlterEnum
ALTER TYPE "ConsentPurpose" ADD VALUE 'CLUB_MEMBERSHIP';

-- AlterTable
ALTER TABLE "customers" ADD COLUMN     "clubJoinedAt" TIMESTAMPTZ(3);

-- AlterTable
ALTER TABLE "salon_settings" ADD COLUMN     "customerCancellationHours" INTEGER NOT NULL DEFAULT 24;


-- Plazo de anulación del cliente: de 0 a 7 días (E-019, D3).
ALTER TABLE "salon_settings" ADD CONSTRAINT "salon_settings_customer_cancellation"
  CHECK ("customerCancellationHours" BETWEEN 0 AND 168);
