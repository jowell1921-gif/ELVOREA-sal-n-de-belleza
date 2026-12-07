-- Integridad y seguridad que Prisma no expresa en el esquema.

-- ─── Citas: nunca dos citas activas solapadas del mismo profesional ───────────────────────────
-- La disponibilidad se calcula en el servidor, pero dos personas pueden pedir el mismo hueco a la
-- vez. La garantía final la da PostgreSQL: la segunda inserción falla (SQLSTATE 23P01) y la API
-- responde «hueco ya ocupado». btree_gist permite combinar «=» (profesional) con «&&» (rangos).
CREATE EXTENSION IF NOT EXISTS btree_gist;

ALTER TABLE "appointments"
  ADD CONSTRAINT "appointments_no_overlap"
  EXCLUDE USING gist (
    "professionalId" WITH =,
    tstzrange("startsAt", "endsAt", '[)') WITH &&
  ) WHERE ("status" IN ('PENDING', 'CONFIRMED'));

ALTER TABLE "appointments" ADD CONSTRAINT "appointments_valid_range" CHECK ("endsAt" > "startsAt");
ALTER TABLE "appointments" ADD CONSTRAINT "appointments_price_non_negative" CHECK ("priceCents" >= 0);
ALTER TABLE "appointments" ADD CONSTRAINT "appointments_duration_positive" CHECK ("durationMinutes" > 0);

ALTER TABLE "time_off" ADD CONSTRAINT "time_off_valid_range" CHECK ("endsAt" > "startsAt");

-- ─── Horarios: día ISO 1–7 y minutos dentro del día ──────────────────────────────────────────
ALTER TABLE "business_hours" ADD CONSTRAINT "business_hours_valid"
  CHECK ("weekday" BETWEEN 1 AND 7 AND "opensAt" >= 0 AND "closesAt" <= 1440 AND "opensAt" < "closesAt");
ALTER TABLE "professional_schedules" ADD CONSTRAINT "professional_schedules_valid"
  CHECK ("weekday" BETWEEN 1 AND 7 AND "startsAt" >= 0 AND "endsAt" <= 1440 AND "startsAt" < "endsAt");

-- ─── Catálogo ────────────────────────────────────────────────────────────────────────────────
ALTER TABLE "services" ADD CONSTRAINT "services_valid"
  CHECK ("durationMinutes" > 0 AND "durationMinutes" % 5 = 0 AND "bufferMinutes" >= 0 AND "priceCents" >= 0);
ALTER TABLE "professionals" ADD CONSTRAINT "professionals_years_non_negative" CHECK ("yearsOfExperience" >= 0);

-- ─── Filas únicas de configuración ───────────────────────────────────────────────────────────
ALTER TABLE "salon_settings" ADD CONSTRAINT "salon_settings_single_row" CHECK ("id" = 1);
ALTER TABLE "salon_settings" ADD CONSTRAINT "salon_settings_booking_rules"
  CHECK ("bookingLeadMinutes" >= 0 AND "bookingHorizonDays" > 0 AND "slotIntervalMinutes" IN (5, 10, 15, 20, 30, 60));
ALTER TABLE "membership_program" ADD CONSTRAINT "membership_program_single_row" CHECK ("id" = 1);
ALTER TABLE "membership_program" ADD CONSTRAINT "membership_program_window" CHECK ("windowMonths" BETWEEN 1 AND 60);
ALTER TABLE "membership_tiers" ADD CONSTRAINT "membership_tiers_min_visits" CHECK ("minVisits" >= 0);

-- ─── Formatos ────────────────────────────────────────────────────────────────────────────────
ALTER TABLE "customers" ADD CONSTRAINT "customers_email_normalized"
  CHECK (position('@' in "email") > 1 AND "email" = lower("email"));
ALTER TABLE "admin_users" ADD CONSTRAINT "admin_users_email_normalized"
  CHECK (position('@' in "email") > 1 AND "email" = lower("email"));
ALTER TABLE "contact_messages" ADD CONSTRAINT "contact_messages_email_format" CHECK (position('@' in "email") > 1);
ALTER TABLE "contact_messages" ADD CONSTRAINT "contact_messages_dedupe_key_hex" CHECK ("dedupeKey" ~ '^[0-9a-f]{64}$');
ALTER TABLE "consent_records" ADD CONSTRAINT "consent_records_ip_hash_hex"
  CHECK ("ipHash" IS NULL OR "ipHash" ~ '^[0-9a-f]{64}$');
-- Cada consentimiento pertenece a un mensaje o a un cliente.
ALTER TABLE "consent_records" ADD CONSTRAINT "consent_records_has_subject"
  CHECK ("contactMessageId" IS NOT NULL OR "customerId" IS NOT NULL);

-- ─── Seguridad en Supabase ───────────────────────────────────────────────────────────────────
-- La API pública (PostgREST) usa los roles «anon» y «authenticated». Con RLS activado y sin
-- políticas no pueden leer ni escribir; además se retiran todos sus permisos (RLS no cubre
-- TRUNCATE), también los de las tablas futuras. El servidor accede como propietario, con Prisma.
-- En PostgreSQL local o en CI esos roles no existen y el bloque DO no hace nada.
DO $$
DECLARE
  table_name text;
  role_name text;
BEGIN
  FOR table_name IN
    SELECT tablename FROM pg_tables WHERE schemaname = 'public'
  LOOP
    EXECUTE format('ALTER TABLE %I ENABLE ROW LEVEL SECURITY', table_name);
    FOREACH role_name IN ARRAY ARRAY['anon', 'authenticated'] LOOP
      IF EXISTS (SELECT 1 FROM pg_roles WHERE rolname = role_name) THEN
        EXECUTE format('REVOKE ALL ON TABLE %I FROM %I', table_name, role_name);
      END IF;
    END LOOP;
  END LOOP;

  FOREACH role_name IN ARRAY ARRAY['anon', 'authenticated'] LOOP
    IF EXISTS (SELECT 1 FROM pg_roles WHERE rolname = role_name) THEN
      EXECUTE format('ALTER DEFAULT PRIVILEGES IN SCHEMA public REVOKE ALL ON TABLES FROM %I', role_name);
      EXECUTE format('ALTER DEFAULT PRIVILEGES IN SCHEMA public REVOKE ALL ON SEQUENCES FROM %I', role_name);
      EXECUTE format('ALTER DEFAULT PRIVILEGES IN SCHEMA public REVOKE ALL ON FUNCTIONS FROM %I', role_name);
    END IF;
  END LOOP;
END
$$;
