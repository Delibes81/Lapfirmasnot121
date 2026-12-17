-- =====================================================================
-- BORRADOR PARA REVISIÓN — NO ES UNA MIGRACIÓN Y NO SE HA APLICADO.
-- Vive en docs/ a propósito: `supabase db push` no lo toma.
-- Cuando se apruebe, se parte en migraciones dentro de supabase/migrations
-- y se prueba primero en un Supabase local (`pnpm dlx supabase start`).
-- =====================================================================

-- ---------- 1. Usuarios y roles ----------
CREATE TYPE app_role AS ENUM ('admin_sistemas', 'recepcion');

CREATE TABLE profiles (
  user_id    uuid PRIMARY KEY REFERENCES auth.users(id) ON DELETE CASCADE,
  full_name  text NOT NULL,
  role       app_role NOT NULL,
  active     boolean NOT NULL DEFAULT true,
  created_at timestamptz NOT NULL DEFAULT now()
);

-- Ayudante para las políticas RLS
CREATE FUNCTION current_app_role() RETURNS app_role
LANGUAGE sql STABLE SECURITY DEFINER SET search_path = public AS $$
  SELECT role FROM profiles WHERE user_id = auth.uid() AND active
$$;

-- ---------- 2. Salas ----------
CREATE TYPE room_kind AS ENUM ('sala', 'calle');

CREATE TABLE rooms (
  id         uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  name       text UNIQUE NOT NULL,          -- "Sala 1", "Firmas a calle"
  kind       room_kind NOT NULL DEFAULT 'sala',
  floor      text,
  sort_order int NOT NULL DEFAULT 0,
  active     boolean NOT NULL DEFAULT true
);

ALTER TABLE laptops ADD COLUMN room_id uuid REFERENCES rooms(id);
-- Estado operativo nuevo (convive con `status` mientras se migra el flujo de calle):
--   disponible | entregada (recepción) | en_calle | con_falla | laboratorio | baja
CREATE TYPE laptop_condition AS ENUM ('disponible','entregada','en_calle','con_falla','laboratorio','baja');
ALTER TABLE laptops ADD COLUMN condition laptop_condition NOT NULL DEFAULT 'disponible';

-- ---------- 3. Lectores biométricos ----------
CREATE TYPE reader_status AS ENUM ('activo','con_falla','reportado_colegio','baja','reemplazo');

ALTER TABLE biometric_devices
  ADD COLUMN laptop_id      text REFERENCES laptops(id) ON DELETE SET NULL,
  ADD COLUMN status         reader_status NOT NULL DEFAULT 'activo',
  ADD COLUMN colegio_date   date,
  ADD COLUMN colegio_folio  text,
  ADD COLUMN replaces_id    uuid REFERENCES biometric_devices(id),   -- este lector sustituye a…
  ADD COLUMN notes          text;

-- Un lector "vivo" por laptop
CREATE UNIQUE INDEX one_live_reader_per_laptop
  ON biometric_devices(laptop_id) WHERE laptop_id IS NOT NULL AND status <> 'baja';

-- Si está reportado al Colegio, fecha y folio son obligatorios
ALTER TABLE biometric_devices ADD CONSTRAINT colegio_requires_folio
  CHECK (status <> 'reportado_colegio' OR (colegio_date IS NOT NULL AND colegio_folio IS NOT NULL));

-- Historial de cambios de estado del lector (lo llena un trigger)
CREATE TABLE biometric_status_log (
  id          bigint GENERATED ALWAYS AS IDENTITY PRIMARY KEY,
  device_id   uuid NOT NULL REFERENCES biometric_devices(id) ON DELETE CASCADE,
  old_status  reader_status,
  new_status  reader_status NOT NULL,
  laptop_id   text,
  changed_by  uuid REFERENCES auth.users(id) DEFAULT auth.uid(),
  changed_at  timestamptz NOT NULL DEFAULT now()
);

-- ---------- 4. Bitácora de fallas (laptops y lectores) ----------
CREATE TYPE incident_status AS ENUM ('abierta','en_revision','enviada_laboratorio','reportada_colegio','resuelta');

CREATE TABLE incidents (
  id            bigint GENERATED ALWAYS AS IDENTITY PRIMARY KEY,  -- se muestra como F-0042
  laptop_id     text REFERENCES laptops(id) ON DELETE SET NULL,
  device_id     uuid REFERENCES biometric_devices(id) ON DELETE SET NULL,
  category      text NOT NULL,          -- usb, bateria, pantalla, no_enciende, software, lector_no_captura, otra
  description   text NOT NULL,
  blocks_use    boolean NOT NULL DEFAULT false,   -- true => laptop pasa a con_falla
  status        incident_status NOT NULL DEFAULT 'abierta',
  resolution    text,
  reported_by   uuid REFERENCES auth.users(id) DEFAULT auth.uid(),
  reported_at   timestamptz NOT NULL DEFAULT now(),
  resolved_by   uuid REFERENCES auth.users(id),
  resolved_at   timestamptz,
  CHECK (laptop_id IS NOT NULL OR device_id IS NOT NULL)
);

-- ---------- 5. Mantenimiento de los viernes ----------
CREATE TYPE battery_health AS ENUM ('buena','regular','mala');
CREATE TYPE port_status    AS ENUM ('ok','falla');

CREATE TABLE maintenance_checks (
  id            bigint GENERATED ALWAYS AS IDENTITY PRIMARY KEY,
  laptop_id     text NOT NULL REFERENCES laptops(id) ON DELETE CASCADE,
  check_date    date NOT NULL,                       -- el viernes de la revisión
  battery       battery_health NOT NULL,
  battery_pct   smallint CHECK (battery_pct BETWEEN 0 AND 100),
  usb           port_status NOT NULL,
  notes         text,
  performed_by  uuid REFERENCES auth.users(id) DEFAULT auth.uid(),
  created_at    timestamptz NOT NULL DEFAULT now(),
  UNIQUE (laptop_id, check_date)
);

-- ---------- 6. Envíos a laboratorio (decisión del encargado) ----------
CREATE TABLE lab_visits (
  id                 bigint GENERATED ALWAYS AS IDENTITY PRIMARY KEY,
  laptop_id          text NOT NULL REFERENCES laptops(id) ON DELETE CASCADE,
  maintenance_id     bigint REFERENCES maintenance_checks(id),
  incident_id        bigint REFERENCES incidents(id),
  reason             text NOT NULL,
  provider           text,
  reader_kept        boolean NOT NULL DEFAULT false,   -- ¿el lector viaja con la laptop?
  sent_by            uuid REFERENCES auth.users(id) DEFAULT auth.uid(),
  sent_at            timestamptz NOT NULL DEFAULT now(),
  expected_back      date,
  returned_at        timestamptz,
  result             text
);
CREATE UNIQUE INDEX one_open_lab_visit ON lab_visits(laptop_id) WHERE returned_at IS NULL;

-- ---------- 7. Recepción: préstamos de laptops de sala ----------
CREATE TYPE signature_type AS ENUM ('fe_hechos','biometrico_ine');

CREATE TABLE room_loans (
  id              bigint GENERATED ALWAYS AS IDENTITY PRIMARY KEY,
  laptop_id       text NOT NULL REFERENCES laptops(id),
  room_id         uuid NOT NULL REFERENCES rooms(id),
  pasante_id      uuid NOT NULL REFERENCES pasantes(id),
  lawyer_id       uuid REFERENCES lawyers(id),
  signature       signature_type NOT NULL,
  device_id       uuid REFERENCES biometric_devices(id),  -- lector usado (obligatorio si biométrico)
  delivered_at    timestamptz NOT NULL DEFAULT now(),
  expected_back   timestamptz,
  received_at     timestamptz,
  delivered_by    uuid REFERENCES auth.users(id) DEFAULT auth.uid(),
  received_by     uuid REFERENCES auth.users(id),
  notes           text,
  CHECK (signature <> 'biometrico_ine' OR device_id IS NOT NULL),
  CHECK (received_at IS NULL OR received_at >= delivered_at)
);
CREATE UNIQUE INDEX one_open_loan_per_laptop ON room_loans(laptop_id) WHERE received_at IS NULL;

-- ---------- 8. Funciones (RPC) atómicas ----------
-- Cada una valida el rol, cambia la laptop y escribe el registro en UNA transacción
-- (hoy el front hace 2-3 llamadas separadas y puede quedar a medias).
--   deliver_room_laptop(laptop_id, pasante_id, signature, lawyer_id?, expected_back?)  -> room_loans.id
--   receive_room_laptop(loan_id, notes?)
--   report_incident(laptop_id?, device_id?, category, description, blocks_use)          -> incidents.id
--   resolve_incident(incident_id, resolution)
--   save_maintenance_check(laptop_id, check_date, battery, battery_pct, usb, notes)
--   send_to_lab(laptop_id, reason, provider?, expected_back?, reader_kept, maintenance_id?, incident_id?)  [solo admin]
--   return_from_lab(lab_visit_id, result)                                              [solo admin]
--   report_reader_to_colegio(device_id, colegio_date, colegio_folio, notes?)           [solo admin]
--   replace_reader(old_device_id, new_device_id)                                       [solo admin]
--   move_laptop(laptop_id, room_id)                                                    [solo admin]
--   assign_street_laptop / return_street_laptop  (= assignLaptop/returnLaptop actuales, movidas a SQL)

-- ---------- 9. RLS (resumen) ----------
-- Todas las tablas: ENABLE ROW LEVEL SECURITY, y se BORRAN las políticas
-- "Allow all operations for everyone" de laptops y assignments.
--   admin_sistemas : SELECT/INSERT/UPDATE/DELETE en todo.
--   recepcion      : SELECT en rooms, laptops, biometric_devices, pasantes, lawyers, room_loans;
--                    escribir solo vía RPC deliver/receive_room_laptop y report_incident (a confirmar).
--   anon           : nada, salvo lo que se decida conservar de la vista pública (ver preguntas).
-- Ejemplo:
-- CREATE POLICY admin_all ON laptops FOR ALL TO authenticated
--   USING (current_app_role() = 'admin_sistemas') WITH CHECK (current_app_role() = 'admin_sistemas');
-- CREATE POLICY staff_read ON laptops FOR SELECT TO authenticated
--   USING (current_app_role() IS NOT NULL);
