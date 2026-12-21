-- =====================================================================
-- Esquema base: lo que la app ya usa hoy en producción.
--
-- Reemplaza a las migraciones de Bolt (ver supabase/migrations_legacy/), que no
-- se pueden volver a correr desde cero. Todo es idempotente: en una base vacía
-- crea las tablas; en producción, donde ya existen, no cambia nada salvo agregar
-- lo que falte. Las políticas de seguridad se rehacen en la migración siguiente.
-- =====================================================================

DO $$ BEGIN
  CREATE TYPE laptop_status AS ENUM ('disponible', 'en-uso', 'mantenimiento');
EXCEPTION WHEN duplicate_object THEN NULL; END $$;

CREATE OR REPLACE FUNCTION update_updated_at_column()
RETURNS trigger LANGUAGE plpgsql AS $$
BEGIN
  NEW.updated_at = now();
  RETURN NEW;
END;
$$;

-- ---------- laptops ----------
CREATE TABLE IF NOT EXISTS laptops (
  id               text PRIMARY KEY,
  brand            text NOT NULL,
  model            text NOT NULL,
  serial_number    text UNIQUE NOT NULL,
  status           laptop_status NOT NULL DEFAULT 'disponible',
  assigned_user    text,
  biometric_serial text,
  assigned_at      timestamptz,
  created_at       timestamptz NOT NULL DEFAULT now(),
  updated_at       timestamptz NOT NULL DEFAULT now()
);
ALTER TABLE laptops ADD COLUMN IF NOT EXISTS name                 text;
ALTER TABLE laptops ADD COLUMN IF NOT EXISTS assigned_intern      text;
ALTER TABLE laptops ADD COLUMN IF NOT EXISTS default_biometric    text;
ALTER TABLE laptops ADD COLUMN IF NOT EXISTS is_public            boolean DEFAULT true;
ALTER TABLE laptops ADD COLUMN IF NOT EXISTS includes_modem       boolean DEFAULT false;
ALTER TABLE laptops ADD COLUMN IF NOT EXISTS includes_modem_cable boolean DEFAULT false;

-- ---------- assignments (historial de laptops de calle) ----------
CREATE TABLE IF NOT EXISTS assignments (
  id               uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  laptop_id        text NOT NULL REFERENCES laptops(id) ON DELETE CASCADE,
  user_name        text NOT NULL,
  biometric_serial text,
  assigned_at      timestamptz NOT NULL DEFAULT now(),
  returned_at      timestamptz,
  created_at       timestamptz NOT NULL DEFAULT now(),
  updated_at       timestamptz NOT NULL DEFAULT now()
);
ALTER TABLE assignments ADD COLUMN IF NOT EXISTS assigned_intern      text;
ALTER TABLE assignments ADD COLUMN IF NOT EXISTS includes_modem       boolean DEFAULT false;
ALTER TABLE assignments ADD COLUMN IF NOT EXISTS includes_modem_cable boolean DEFAULT false;
ALTER TABLE assignments ADD COLUMN IF NOT EXISTS updated_at           timestamptz NOT NULL DEFAULT now();

-- ---------- catálogos ----------
CREATE TABLE IF NOT EXISTS biometric_devices (
  id            uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  serial_number text UNIQUE NOT NULL,
  created_at    timestamptz NOT NULL DEFAULT now(),
  updated_at    timestamptz NOT NULL DEFAULT now()
);

CREATE TABLE IF NOT EXISTS lawyers (
  id         uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  name       text UNIQUE NOT NULL,
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now()
);

-- Existe en producción pero ninguna migración la creaba.
CREATE TABLE IF NOT EXISTS pasantes (
  id         uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  name       text NOT NULL,
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now()
);

-- ---------- solicitudes desde la vista pública ----------
CREATE TABLE IF NOT EXISTS laptop_requests (
  id                  uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  applicant_name      text NOT NULL,
  lawyer_name         text NOT NULL,
  reason              text NOT NULL,
  requested_laptop_id text NOT NULL,
  status              text NOT NULL DEFAULT 'pendiente',
  created_at          timestamptz NOT NULL DEFAULT now(),
  updated_at          timestamptz NOT NULL DEFAULT now()
);

-- ---------- índices ----------
CREATE INDEX IF NOT EXISTS idx_assignments_laptop_id   ON assignments(laptop_id);
CREATE INDEX IF NOT EXISTS idx_assignments_assigned_at ON assignments(assigned_at DESC);
CREATE INDEX IF NOT EXISTS idx_assignments_returned_at ON assignments(returned_at);

-- ---------- updated_at automático ----------
-- Mismos nombres de trigger que usaban las migraciones viejas, para no duplicarlos en producción.
DO $$
DECLARE t text;
BEGIN
  FOREACH t IN ARRAY ARRAY['laptops','assignments','biometric_devices','lawyers','pasantes'] LOOP
    EXECUTE format('DROP TRIGGER IF EXISTS update_%1$s_updated_at ON %1$I', t);
    EXECUTE format('CREATE TRIGGER update_%1$s_updated_at BEFORE UPDATE ON %1$I
                    FOR EACH ROW EXECUTE FUNCTION update_updated_at_column()', t);
  END LOOP;
  DROP TRIGGER IF EXISTS trigger_update_laptop_requests_updated_at ON laptop_requests;
  CREATE TRIGGER trigger_update_laptop_requests_updated_at BEFORE UPDATE ON laptop_requests
    FOR EACH ROW EXECUTE FUNCTION update_updated_at_column();
END $$;

ALTER TABLE laptops           ENABLE ROW LEVEL SECURITY;
ALTER TABLE assignments       ENABLE ROW LEVEL SECURITY;
ALTER TABLE biometric_devices ENABLE ROW LEVEL SECURITY;
ALTER TABLE lawyers           ENABLE ROW LEVEL SECURITY;
ALTER TABLE pasantes          ENABLE ROW LEVEL SECURITY;
ALTER TABLE laptop_requests   ENABLE ROW LEVEL SECURITY;
