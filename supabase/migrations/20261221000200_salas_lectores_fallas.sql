-- =====================================================================
-- Salas, lectores biométricos ligados a su laptop, bitácora de fallas,
-- mantenimiento de los viernes, laboratorio y préstamos de recepción.
-- =====================================================================

-- ---------- 1. Grupo y estado operativo de cada laptop ----------
DO $$ BEGIN
  CREATE TYPE laptop_pool AS ENUM ('sala', 'calle');
EXCEPTION WHEN duplicate_object THEN NULL; END $$;

DO $$ BEGIN
  CREATE TYPE laptop_condition AS ENUM ('disponible','entregada','en_calle','con_falla','laboratorio','baja');
EXCEPTION WHEN duplicate_object THEN NULL; END $$;

-- Las laptops que ya existen son las de firmas a calle (el flujo actual).
-- Cuando Sistemas liga una laptop a una sala, pasa a 'sala'.
ALTER TABLE laptops ADD COLUMN IF NOT EXISTS pool laptop_pool NOT NULL DEFAULT 'calle';
ALTER TABLE laptops ADD COLUMN IF NOT EXISTS condition laptop_condition NOT NULL DEFAULT 'disponible';

-- Estado operativo inicial a partir del estado de hoy.
UPDATE laptops SET condition = CASE status::text
    WHEN 'en-uso' THEN 'en_calle'::laptop_condition
    WHEN 'mantenimiento' THEN 'con_falla'::laptop_condition
    ELSE 'disponible'::laptop_condition END
WHERE condition = 'disponible';

DO $$ BEGIN
  ALTER TABLE laptops ADD CONSTRAINT laptops_id_pool_key UNIQUE (id, pool);
EXCEPTION WHEN duplicate_table OR duplicate_object THEN NULL; END $$;

-- ---------- 2. Salas ----------
CREATE TABLE IF NOT EXISTS rooms (
  id          uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  number      smallint UNIQUE NOT NULL,
  name        text GENERATED ALWAYS AS ('Sala ' || number) STORED,
  -- Una laptop fija por sala. NULL solo mientras Sistemas no la ha configurado.
  laptop_id   text UNIQUE,
  laptop_pool laptop_pool NOT NULL DEFAULT 'sala' CHECK (laptop_pool = 'sala'),
  created_at  timestamptz NOT NULL DEFAULT now(),
  -- La FK compuesta impide ligar a una sala una laptop de firmas a calle
  -- y que una laptop de sala se pase a calle mientras siga en su sala.
  FOREIGN KEY (laptop_id, laptop_pool) REFERENCES laptops(id, pool) ON UPDATE CASCADE
);

INSERT INTO rooms (number) VALUES (3),(4),(5),(6),(7),(8),(9),(11)
ON CONFLICT (number) DO NOTHING;

-- Solo cambios definitivos de la laptop de una sala (no el laboratorio).
CREATE TABLE IF NOT EXISTS room_laptop_log (
  id          bigint GENERATED ALWAYS AS IDENTITY PRIMARY KEY,
  room_id     uuid NOT NULL REFERENCES rooms(id) ON DELETE CASCADE,
  old_laptop  text,
  new_laptop  text NOT NULL,
  old_retired boolean NOT NULL DEFAULT false,
  changed_by  uuid REFERENCES auth.users(id) ON DELETE SET NULL DEFAULT auth.uid(),
  changed_at  timestamptz NOT NULL DEFAULT now()
);

-- ---------- 3. Lectores biométricos ----------
DO $$ BEGIN
  CREATE TYPE reader_status AS ENUM ('activo','con_falla','reportado_colegio','baja','reemplazo');
EXCEPTION WHEN duplicate_object THEN NULL; END $$;
-- 'reemplazo' lo lleva el lector VIEJO: se va a desechar y su laptop espera el nuevo.
-- Sigue ligado a la laptop hasta que llega el nuevo; entonces pasa a 'baja'.

ALTER TABLE biometric_devices ADD COLUMN IF NOT EXISTS laptop_id     text REFERENCES laptops(id) ON DELETE SET NULL;
ALTER TABLE biometric_devices ADD COLUMN IF NOT EXISTS status        reader_status NOT NULL DEFAULT 'activo';
ALTER TABLE biometric_devices ADD COLUMN IF NOT EXISTS colegio_date  date;
ALTER TABLE biometric_devices ADD COLUMN IF NOT EXISTS colegio_folio text;
ALTER TABLE biometric_devices ADD COLUMN IF NOT EXISTS replaces_id   uuid REFERENCES biometric_devices(id) ON DELETE SET NULL;
ALTER TABLE biometric_devices ADD COLUMN IF NOT EXISTS notes         text;

CREATE UNIQUE INDEX IF NOT EXISTS one_live_reader_per_laptop
  ON biometric_devices(laptop_id) WHERE laptop_id IS NOT NULL AND status <> 'baja';

DO $$ BEGIN
  ALTER TABLE biometric_devices ADD CONSTRAINT colegio_requires_folio
    CHECK (status <> 'reportado_colegio' OR (colegio_date IS NOT NULL AND colegio_folio IS NOT NULL));
EXCEPTION WHEN duplicate_object THEN NULL; END $$;

-- Liga inicial: el "biométrico por defecto" que ya tiene cada laptop (por número de serie).
UPDATE biometric_devices d SET laptop_id = x.laptop_id
FROM (
  SELECT DISTINCT ON (d2.id) d2.id AS device_id, l.id AS laptop_id
  FROM laptops l JOIN biometric_devices d2 ON d2.serial_number = l.default_biometric
  WHERE NOT EXISTS (SELECT 1 FROM biometric_devices o WHERE o.laptop_id = l.id AND o.status <> 'baja')
  ORDER BY d2.id, l.id
) x
WHERE d.id = x.device_id AND d.laptop_id IS NULL
  AND NOT EXISTS (
    SELECT 1 FROM laptops l2
    WHERE l2.default_biometric = d.serial_number AND l2.id <> x.laptop_id);

CREATE TABLE IF NOT EXISTS biometric_status_log (
  id          bigint GENERATED ALWAYS AS IDENTITY PRIMARY KEY,
  device_id   uuid NOT NULL REFERENCES biometric_devices(id) ON DELETE CASCADE,
  old_status  reader_status,
  new_status  reader_status NOT NULL,
  laptop_id   text,
  changed_by  uuid REFERENCES auth.users(id) ON DELETE SET NULL DEFAULT auth.uid(),
  changed_at  timestamptz NOT NULL DEFAULT now()
);

CREATE OR REPLACE FUNCTION log_reader_status() RETURNS trigger
LANGUAGE plpgsql SECURITY DEFINER SET search_path = public AS $$
BEGIN
  IF TG_OP = 'INSERT' OR NEW.status IS DISTINCT FROM OLD.status OR NEW.laptop_id IS DISTINCT FROM OLD.laptop_id THEN
    INSERT INTO biometric_status_log (device_id, old_status, new_status, laptop_id)
    VALUES (NEW.id, CASE WHEN TG_OP = 'UPDATE' THEN OLD.status END, NEW.status, NEW.laptop_id);
  END IF;
  RETURN NEW;
END;
$$;
DROP TRIGGER IF EXISTS biometric_devices_status_log ON biometric_devices;
CREATE TRIGGER biometric_devices_status_log AFTER INSERT OR UPDATE ON biometric_devices
  FOR EACH ROW EXECUTE FUNCTION log_reader_status();

-- ---------- 4. Bitácora de fallas ----------
DO $$ BEGIN
  CREATE TYPE incident_status AS ENUM ('abierta','en_revision','enviada_laboratorio','reportada_colegio','resuelta');
EXCEPTION WHEN duplicate_object THEN NULL; END $$;

CREATE TABLE IF NOT EXISTS incidents (
  id           bigint GENERATED ALWAYS AS IDENTITY PRIMARY KEY,   -- se muestra como F-0042
  laptop_id    text REFERENCES laptops(id) ON DELETE SET NULL,
  device_id    uuid REFERENCES biometric_devices(id) ON DELETE SET NULL,
  category     text NOT NULL CHECK (category IN
                 ('usb','bateria','pantalla','no_enciende','software','lector_no_captura','otra')),
  description  text NOT NULL CHECK (length(trim(description)) > 0),
  blocks_use   boolean NOT NULL DEFAULT false,
  status       incident_status NOT NULL DEFAULT 'abierta',
  resolution   text,
  reported_by  uuid REFERENCES auth.users(id) ON DELETE SET NULL DEFAULT auth.uid(),
  reported_at  timestamptz NOT NULL DEFAULT now(),
  resolved_by  uuid REFERENCES auth.users(id) ON DELETE SET NULL,
  resolved_at  timestamptz,
  CHECK (laptop_id IS NOT NULL OR device_id IS NOT NULL),
  CHECK ((status = 'resuelta') = (resolved_at IS NOT NULL))
);
CREATE INDEX IF NOT EXISTS idx_incidents_laptop ON incidents(laptop_id) WHERE status <> 'resuelta';
CREATE INDEX IF NOT EXISTS idx_incidents_device ON incidents(device_id) WHERE status <> 'resuelta';

-- ---------- 5. Mantenimiento de los viernes ----------
DO $$ BEGIN
  CREATE TYPE battery_health AS ENUM ('buena','regular','mala');
EXCEPTION WHEN duplicate_object THEN NULL; END $$;
DO $$ BEGIN
  CREATE TYPE port_status AS ENUM ('ok','falla');
EXCEPTION WHEN duplicate_object THEN NULL; END $$;

CREATE TABLE IF NOT EXISTS maintenance_checks (
  id           bigint GENERATED ALWAYS AS IDENTITY PRIMARY KEY,
  laptop_id    text NOT NULL REFERENCES laptops(id) ON DELETE CASCADE,
  check_date   date NOT NULL,        -- el viernes de la revisión (una de calle que estaba fuera se guarda después con la misma fecha)
  battery      battery_health NOT NULL,
  battery_pct  smallint CHECK (battery_pct BETWEEN 0 AND 100),
  usb          port_status NOT NULL,
  notes        text,
  performed_by uuid REFERENCES auth.users(id) ON DELETE SET NULL DEFAULT auth.uid(),
  created_at   timestamptz NOT NULL DEFAULT now(),
  updated_at   timestamptz NOT NULL DEFAULT now(),
  UNIQUE (laptop_id, check_date),
  CHECK (extract(isodow FROM check_date) = 5)
);
DROP TRIGGER IF EXISTS update_maintenance_checks_updated_at ON maintenance_checks;
CREATE TRIGGER update_maintenance_checks_updated_at BEFORE UPDATE ON maintenance_checks
  FOR EACH ROW EXECUTE FUNCTION update_updated_at_column();

-- ---------- 6. Laboratorio ----------
CREATE TABLE IF NOT EXISTS lab_visits (
  id             bigint GENERATED ALWAYS AS IDENTITY PRIMARY KEY,
  laptop_id      text NOT NULL REFERENCES laptops(id) ON DELETE CASCADE,
  maintenance_id bigint REFERENCES maintenance_checks(id) ON DELETE SET NULL,
  incident_id    bigint REFERENCES incidents(id) ON DELETE SET NULL,
  reason         text NOT NULL CHECK (length(trim(reason)) > 0),
  provider       text,
  reader_kept    boolean NOT NULL DEFAULT false,   -- ¿el lector viaja con la laptop?
  sent_by        uuid REFERENCES auth.users(id) ON DELETE SET NULL DEFAULT auth.uid(),
  sent_at        timestamptz NOT NULL DEFAULT now(),
  expected_back  date,
  returned_at    timestamptz,
  returned_by    uuid REFERENCES auth.users(id) ON DELETE SET NULL,
  result         text
);
CREATE UNIQUE INDEX IF NOT EXISTS one_open_lab_visit ON lab_visits(laptop_id) WHERE returned_at IS NULL;

-- ---------- 7. Recepción ----------
CREATE TABLE IF NOT EXISTS asistentes (
  id         uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  name       text UNIQUE NOT NULL,
  detail     text,                                  -- puesto y equipo, p. ej. "Asist. A · equipo Lic. Rocha Arreola"
  active     boolean NOT NULL DEFAULT true,
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now()
);
DROP TRIGGER IF EXISTS update_asistentes_updated_at ON asistentes;
CREATE TRIGGER update_asistentes_updated_at BEFORE UPDATE ON asistentes
  FOR EACH ROW EXECUTE FUNCTION update_updated_at_column();

-- Puesto/equipo también para abogados (opcional).
ALTER TABLE lawyers ADD COLUMN IF NOT EXISTS detail text;

DO $$ BEGIN
  CREATE TYPE borrower_kind AS ENUM ('pasante','asistente','abogado');
EXCEPTION WHEN duplicate_object THEN NULL; END $$;
DO $$ BEGIN
  CREATE TYPE signature_type AS ENUM ('fe_hechos','biometrico_ine');
EXCEPTION WHEN duplicate_object THEN NULL; END $$;

CREATE TABLE IF NOT EXISTS room_loans (
  id            bigint GENERATED ALWAYS AS IDENTITY PRIMARY KEY,
  room_id       uuid NOT NULL REFERENCES rooms(id),
  laptop_id     text NOT NULL REFERENCES laptops(id),   -- la laptop de la sala en ese momento
  borrower_kind borrower_kind NOT NULL,
  pasante_id    uuid REFERENCES pasantes(id) ON DELETE SET NULL,
  asistente_id  uuid REFERENCES asistentes(id) ON DELETE SET NULL,
  lawyer_id     uuid REFERENCES lawyers(id) ON DELETE SET NULL,
  borrower_name text NOT NULL,                          -- copia del nombre, por si después se borra la persona
  signature     signature_type NOT NULL,
  device_id     uuid REFERENCES biometric_devices(id) ON DELETE SET NULL,
  delivered_at  timestamptz NOT NULL DEFAULT now(),
  received_at   timestamptz,
  delivered_by  uuid REFERENCES auth.users(id) ON DELETE SET NULL DEFAULT auth.uid(),
  received_by   uuid REFERENCES auth.users(id) ON DELETE SET NULL,
  notes         text,
  CHECK (num_nonnulls(pasante_id, asistente_id, lawyer_id) <= 1),
  CHECK (received_at IS NULL OR received_at >= delivered_at)
);
CREATE UNIQUE INDEX IF NOT EXISTS one_open_loan_per_laptop ON room_loans(laptop_id) WHERE received_at IS NULL;
CREATE INDEX IF NOT EXISTS idx_room_loans_delivered ON room_loans(delivered_at DESC);
