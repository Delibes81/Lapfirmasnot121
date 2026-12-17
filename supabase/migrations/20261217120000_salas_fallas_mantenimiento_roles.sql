/*
  # Salas, lectores ligados, bitácora de fallas, mantenimiento semanal, recepción y roles

  IMPORTANTE: esta migración NO se ha ejecutado contra la base de datos real.
  Revisarla y probarla en un proyecto de Supabase de pruebas antes de aplicarla.

  1. Nuevas tablas
    - `rooms`               Salas de firma de la notaría.
    - `incidents`           Bitácora de fallas de laptops y lectores biométricos.
    - `maintenance_checks`  Revisión semanal (viernes) de batería y puerto USB.
    - `user_roles`          Rol de cada usuario: 'admin' (sistemas) o 'recepcion'.

  2. Cambios a tablas existentes
    - `laptops`            Ubicación (sala o calle), sala, datos de inventario.
    - `biometric_devices`  Laptop ligada, modelo, estado y datos de baja ante el Colegio.
    - `assignments`        Tipo de firma, sala, quién entregó y quién recibió.

  3. Funciones
    - `app_role()`, `is_admin()`, `is_staff()`      Ayudas para las políticas.
    - `reception_hand_out(...)` / `reception_return(...)`
        Recepción entrega y recibe laptops de sala sin tener permiso de escritura
        directo sobre `laptops` y `assignments`.

  4. Seguridad (RLS)
    - Se reemplazan TODAS las políticas de las tablas tocadas.
    - Público (sin sesión): ve laptops y salas, puede solicitar equipo y reportar fallas.
    - Recepción: ve laptops, salas, lectores, pasantes, abogados y asignaciones;
      entrega y recibe laptops de sala por medio de las funciones de arriba.
    - Administrador: puede todo.
*/

-- ---------------------------------------------------------------------------
-- 0. Utilidades
-- ---------------------------------------------------------------------------
CREATE OR REPLACE FUNCTION set_current_timestamp_updated_at()
RETURNS TRIGGER AS $$
BEGIN
  NEW.updated_at = NOW();
  RETURN NEW;
END;
$$ LANGUAGE plpgsql;

-- ---------------------------------------------------------------------------
-- 1. Roles de usuario
-- ---------------------------------------------------------------------------
CREATE TABLE IF NOT EXISTS user_roles (
  user_id      uuid PRIMARY KEY REFERENCES auth.users(id) ON DELETE CASCADE,
  role         text NOT NULL CHECK (role IN ('admin', 'recepcion')),
  display_name text,
  created_at   timestamptz NOT NULL DEFAULT now(),
  updated_at   timestamptz NOT NULL DEFAULT now()
);

CREATE OR REPLACE FUNCTION app_role()
RETURNS text
LANGUAGE sql
STABLE
SECURITY DEFINER
SET search_path = public
AS $$
  SELECT role FROM user_roles WHERE user_id = auth.uid();
$$;

CREATE OR REPLACE FUNCTION is_admin()
RETURNS boolean
LANGUAGE sql
STABLE
AS $$ SELECT coalesce(app_role() = 'admin', false); $$;

CREATE OR REPLACE FUNCTION is_staff()
RETURNS boolean
LANGUAGE sql
STABLE
AS $$ SELECT coalesce(app_role() IN ('admin', 'recepcion'), false); $$;

-- ---------------------------------------------------------------------------
-- 2. Salas
-- ---------------------------------------------------------------------------
CREATE TABLE IF NOT EXISTS rooms (
  id         uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  name       text NOT NULL UNIQUE,
  notes      text,
  active     boolean NOT NULL DEFAULT true,
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now()
);

-- ---------------------------------------------------------------------------
-- 3. Laptops: ubicación e inventario
-- ---------------------------------------------------------------------------
ALTER TABLE laptops ADD COLUMN IF NOT EXISTS location_type text NOT NULL DEFAULT 'calle';
ALTER TABLE laptops ADD COLUMN IF NOT EXISTS room_id uuid REFERENCES rooms(id) ON DELETE SET NULL;
ALTER TABLE laptops ADD COLUMN IF NOT EXISTS inventory_number text;
ALTER TABLE laptops ADD COLUMN IF NOT EXISTS processor text;
ALTER TABLE laptops ADD COLUMN IF NOT EXISTS ram text;
ALTER TABLE laptops ADD COLUMN IF NOT EXISTS storage text;
ALTER TABLE laptops ADD COLUMN IF NOT EXISTS purchase_date date;
ALTER TABLE laptops ADD COLUMN IF NOT EXISTS warranty_until date;
ALTER TABLE laptops ADD COLUMN IF NOT EXISTS notes text;

DO $$
BEGIN
  ALTER TABLE laptops ADD CONSTRAINT laptops_location_type_check
    CHECK (location_type IN ('sala', 'calle'));
EXCEPTION WHEN duplicate_object THEN NULL;
END $$;

CREATE INDEX IF NOT EXISTS idx_laptops_room_id ON laptops(room_id);
CREATE INDEX IF NOT EXISTS idx_laptops_location_type ON laptops(location_type);

-- ---------------------------------------------------------------------------
-- 4. Lectores biométricos: laptop ligada y ciclo de baja ante el Colegio
-- ---------------------------------------------------------------------------
ALTER TABLE biometric_devices ADD COLUMN IF NOT EXISTS laptop_id text REFERENCES laptops(id) ON DELETE SET NULL;
ALTER TABLE biometric_devices ADD COLUMN IF NOT EXISTS model text;
ALTER TABLE biometric_devices ADD COLUMN IF NOT EXISTS status text NOT NULL DEFAULT 'activo';
ALTER TABLE biometric_devices ADD COLUMN IF NOT EXISTS colegio_reported_at timestamptz;
ALTER TABLE biometric_devices ADD COLUMN IF NOT EXISTS colegio_folio text;
ALTER TABLE biometric_devices ADD COLUMN IF NOT EXISTS retired_at timestamptz;
ALTER TABLE biometric_devices ADD COLUMN IF NOT EXISTS replaced_by uuid REFERENCES biometric_devices(id) ON DELETE SET NULL;
ALTER TABLE biometric_devices ADD COLUMN IF NOT EXISTS notes text;

DO $$
BEGIN
  ALTER TABLE biometric_devices ADD CONSTRAINT biometric_devices_status_check
    CHECK (status IN ('activo', 'con_falla', 'reportado_colegio', 'baja'));
EXCEPTION WHEN duplicate_object THEN NULL;
END $$;

-- Un solo lector vigente por laptop (los dados de baja no cuentan).
CREATE UNIQUE INDEX IF NOT EXISTS uq_biometric_active_per_laptop
  ON biometric_devices(laptop_id)
  WHERE laptop_id IS NOT NULL AND status <> 'baja';

-- Pasar el "biométrico por defecto" (texto) al nuevo vínculo real.
UPDATE biometric_devices bd
   SET laptop_id = l.id
  FROM laptops l
 WHERE l.default_biometric IS NOT NULL
   AND bd.serial_number = l.default_biometric
   AND bd.laptop_id IS NULL
   AND NOT EXISTS (
     SELECT 1 FROM biometric_devices other
      WHERE other.laptop_id = l.id AND other.status <> 'baja'
   );

-- ---------------------------------------------------------------------------
-- 5. Asignaciones: datos de recepción
-- ---------------------------------------------------------------------------
ALTER TABLE assignments ADD COLUMN IF NOT EXISTS signing_type text;
ALTER TABLE assignments ADD COLUMN IF NOT EXISTS room_id uuid REFERENCES rooms(id) ON DELETE SET NULL;
ALTER TABLE assignments ADD COLUMN IF NOT EXISTS handed_out_by text;
ALTER TABLE assignments ADD COLUMN IF NOT EXISTS received_by text;
-- La laptop de sala se presta a quien le toque la sala: pasante, asistente o abogado.
-- assigned_intern guarda el nombre de quien la tiene; user_name, el abogado responsable.
ALTER TABLE assignments ADD COLUMN IF NOT EXISTS borrower_role text;

DO $$
BEGIN
  ALTER TABLE assignments ADD CONSTRAINT assignments_borrower_role_check
    CHECK (borrower_role IS NULL OR borrower_role IN ('pasante', 'asistente', 'abogado'));
EXCEPTION WHEN duplicate_object THEN NULL;
END $$;

DO $$
BEGIN
  ALTER TABLE assignments ADD CONSTRAINT assignments_signing_type_check
    CHECK (signing_type IS NULL OR signing_type IN ('fe_de_hechos', 'biometricos', 'firma_calle', 'otro'));
EXCEPTION WHEN duplicate_object THEN NULL;
END $$;

CREATE INDEX IF NOT EXISTS idx_assignments_room_id ON assignments(room_id);

-- ---------------------------------------------------------------------------
-- 6. Bitácora de fallas
-- ---------------------------------------------------------------------------
CREATE TABLE IF NOT EXISTS incidents (
  id                  uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  equipment_type      text NOT NULL CHECK (equipment_type IN ('laptop', 'biometrico')),
  laptop_id           text REFERENCES laptops(id) ON DELETE SET NULL,
  biometric_device_id uuid REFERENCES biometric_devices(id) ON DELETE SET NULL,
  room_id             uuid REFERENCES rooms(id) ON DELETE SET NULL,
  category            text NOT NULL DEFAULT 'otro'
                      CHECK (category IN ('bateria', 'usb', 'pantalla', 'teclado', 'encendido',
                                          'software', 'red', 'lector', 'otro')),
  severity            text NOT NULL DEFAULT 'media' CHECK (severity IN ('baja', 'media', 'alta')),
  description         text NOT NULL,
  reported_by         text NOT NULL,
  last_user           text,
  status              text NOT NULL DEFAULT 'abierta'
                      CHECK (status IN ('abierta', 'en_laboratorio', 'reportada_colegio', 'resuelta', 'baja')),
  lab_sent_at         timestamptz,
  lab_returned_at     timestamptz,
  lab_notes           text,
  resolution          text,
  resolved_at         timestamptz,
  created_at          timestamptz NOT NULL DEFAULT now(),
  updated_at          timestamptz NOT NULL DEFAULT now(),
  CHECK (laptop_id IS NOT NULL OR biometric_device_id IS NOT NULL)
);

CREATE INDEX IF NOT EXISTS idx_incidents_laptop_id ON incidents(laptop_id);
CREATE INDEX IF NOT EXISTS idx_incidents_biometric ON incidents(biometric_device_id);
CREATE INDEX IF NOT EXISTS idx_incidents_status ON incidents(status);

-- Al reportar: guardar la sala y quién tuvo la laptop al último.
CREATE OR REPLACE FUNCTION incidents_fill_context()
RETURNS TRIGGER
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
DECLARE
  v_laptop text := NEW.laptop_id;
BEGIN
  IF v_laptop IS NULL AND NEW.biometric_device_id IS NOT NULL THEN
    SELECT laptop_id INTO v_laptop FROM biometric_devices WHERE id = NEW.biometric_device_id;
    NEW.laptop_id := v_laptop;
  END IF;

  -- Falla de lector reportada desde la laptop: se liga al lector activo de esa laptop.
  IF NEW.equipment_type = 'biometrico' AND NEW.biometric_device_id IS NULL AND v_laptop IS NOT NULL THEN
    SELECT id INTO NEW.biometric_device_id
      FROM biometric_devices
     WHERE laptop_id = v_laptop AND status <> 'baja'
     LIMIT 1;
  END IF;

  -- El lector con falla queda marcado para que se vea en Biométricos.
  IF NEW.equipment_type = 'biometrico' AND NEW.biometric_device_id IS NOT NULL THEN
    UPDATE biometric_devices SET status = 'con_falla'
     WHERE id = NEW.biometric_device_id AND status = 'activo';
  END IF;

  IF v_laptop IS NOT NULL THEN
    IF NEW.room_id IS NULL THEN
      SELECT room_id INTO NEW.room_id FROM laptops WHERE id = v_laptop;
    END IF;
    SELECT coalesce(nullif(a.assigned_intern, ''), a.user_name)
      INTO NEW.last_user
      FROM assignments a
     WHERE a.laptop_id = v_laptop
     ORDER BY a.assigned_at DESC
     LIMIT 1;
  END IF;

  -- Lo que se reporta desde fuera siempre entra como abierta.
  IF NOT is_admin() THEN
    NEW.status := 'abierta';
    NEW.lab_sent_at := NULL;
    NEW.lab_returned_at := NULL;
    NEW.resolved_at := NULL;
  END IF;

  RETURN NEW;
END;
$$;

DROP TRIGGER IF EXISTS trg_incidents_fill_context ON incidents;
CREATE TRIGGER trg_incidents_fill_context
BEFORE INSERT ON incidents
FOR EACH ROW EXECUTE FUNCTION incidents_fill_context();

-- ---------------------------------------------------------------------------
-- 7. Mantenimiento semanal
-- ---------------------------------------------------------------------------
CREATE TABLE IF NOT EXISTS maintenance_checks (
  id             uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  laptop_id      text NOT NULL REFERENCES laptops(id) ON DELETE CASCADE,
  check_date     date NOT NULL DEFAULT current_date,
  battery_status text NOT NULL CHECK (battery_status IN ('ok', 'degradada', 'falla')),
  usb_status     text NOT NULL CHECK (usb_status IN ('ok', 'falla')),
  notes          text,
  checked_by     text,
  incident_id    uuid REFERENCES incidents(id) ON DELETE SET NULL,
  created_at     timestamptz NOT NULL DEFAULT now(),
  updated_at     timestamptz NOT NULL DEFAULT now(),
  UNIQUE (laptop_id, check_date)
);

CREATE INDEX IF NOT EXISTS idx_maintenance_laptop_date ON maintenance_checks(laptop_id, check_date DESC);

-- ---------------------------------------------------------------------------
-- 8. Triggers de updated_at
-- ---------------------------------------------------------------------------
DO $$
DECLARE t text;
BEGIN
  FOREACH t IN ARRAY ARRAY['user_roles', 'rooms', 'incidents', 'maintenance_checks'] LOOP
    EXECUTE format('DROP TRIGGER IF EXISTS trg_%1$s_updated_at ON %1$I', t);
    EXECUTE format('CREATE TRIGGER trg_%1$s_updated_at BEFORE UPDATE ON %1$I
                    FOR EACH ROW EXECUTE FUNCTION set_current_timestamp_updated_at()', t);
  END LOOP;
END $$;

-- ---------------------------------------------------------------------------
-- 9. Recepción: entregar y recibir laptops de sala
-- ---------------------------------------------------------------------------
-- Versión anterior de 4 parámetros, si existiera.
DROP FUNCTION IF EXISTS reception_hand_out(text, text, text, text);

CREATE OR REPLACE FUNCTION reception_hand_out(
  p_laptop_id     text,
  p_borrower      text,
  p_borrower_role text,
  p_lawyer        text,
  p_signing_type  text
)
RETURNS uuid
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
DECLARE
  v_laptop  laptops%ROWTYPE;
  v_reader  text;
  v_id      uuid;
  v_by      text;
BEGIN
  IF NOT is_staff() THEN
    RAISE EXCEPTION 'No tienes permiso para entregar equipos';
  END IF;
  IF coalesce(trim(p_borrower), '') = '' THEN
    RAISE EXCEPTION 'Indica quién se lleva la laptop';
  END IF;
  IF p_borrower_role NOT IN ('pasante', 'asistente', 'abogado') THEN
    RAISE EXCEPTION 'Indica si es pasante, asistente o abogado';
  END IF;
  -- Si se la lleva un abogado, él mismo es el responsable.
  IF p_borrower_role = 'abogado' THEN
    p_lawyer := p_borrower;
  ELSIF coalesce(trim(p_lawyer), '') = '' THEN
    RAISE EXCEPTION 'Indica el abogado responsable';
  END IF;
  IF p_signing_type NOT IN ('fe_de_hechos', 'biometricos', 'otro') THEN
    RAISE EXCEPTION 'Tipo de firma no válido';
  END IF;

  SELECT * INTO v_laptop FROM laptops WHERE id = p_laptop_id FOR UPDATE;
  IF NOT FOUND THEN
    RAISE EXCEPTION 'La laptop no existe';
  END IF;
  IF v_laptop.location_type <> 'sala' AND NOT is_admin() THEN
    RAISE EXCEPTION 'Recepción solo entrega laptops de sala';
  END IF;
  IF v_laptop.status <> 'disponible' THEN
    RAISE EXCEPTION 'La laptop no está disponible';
  END IF;

  SELECT serial_number INTO v_reader
    FROM biometric_devices
   WHERE laptop_id = p_laptop_id AND status <> 'baja'
   LIMIT 1;

  SELECT coalesce(display_name, (SELECT email FROM auth.users WHERE id = auth.uid()))
    INTO v_by FROM user_roles WHERE user_id = auth.uid();

  UPDATE laptops
     SET status = 'en-uso',
         assigned_user = trim(p_lawyer),
         assigned_intern = trim(p_borrower),
         biometric_serial = v_reader,
         assigned_at = now()
   WHERE id = p_laptop_id;

  INSERT INTO assignments (laptop_id, user_name, assigned_intern, borrower_role, biometric_serial,
                           signing_type, room_id, handed_out_by)
  VALUES (p_laptop_id, trim(p_lawyer), trim(p_borrower), p_borrower_role, v_reader,
          p_signing_type, v_laptop.room_id, v_by)
  RETURNING id INTO v_id;

  RETURN v_id;
END;
$$;

CREATE OR REPLACE FUNCTION reception_return(p_laptop_id text)
RETURNS void
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
DECLARE
  v_laptop laptops%ROWTYPE;
  v_by     text;
BEGIN
  IF NOT is_staff() THEN
    RAISE EXCEPTION 'No tienes permiso para recibir equipos';
  END IF;

  SELECT * INTO v_laptop FROM laptops WHERE id = p_laptop_id FOR UPDATE;
  IF NOT FOUND THEN
    RAISE EXCEPTION 'La laptop no existe';
  END IF;
  IF v_laptop.location_type <> 'sala' AND NOT is_admin() THEN
    RAISE EXCEPTION 'Recepción solo recibe laptops de sala';
  END IF;

  SELECT coalesce(display_name, (SELECT email FROM auth.users WHERE id = auth.uid()))
    INTO v_by FROM user_roles WHERE user_id = auth.uid();

  UPDATE assignments
     SET returned_at = now(), received_by = v_by
   WHERE id = (
     SELECT id FROM assignments
      WHERE laptop_id = p_laptop_id AND returned_at IS NULL
      ORDER BY assigned_at DESC LIMIT 1
   );

  UPDATE laptops
     SET status = 'disponible',
         assigned_user = NULL,
         assigned_intern = NULL,
         biometric_serial = NULL,
         includes_modem = false,
         includes_modem_cable = false,
         assigned_at = NULL
   WHERE id = p_laptop_id;
END;
$$;

REVOKE ALL ON FUNCTION reception_hand_out(text, text, text, text, text) FROM public, anon;
REVOKE ALL ON FUNCTION reception_return(text) FROM public, anon;
GRANT EXECUTE ON FUNCTION reception_hand_out(text, text, text, text, text) TO authenticated;
GRANT EXECUTE ON FUNCTION reception_return(text) TO authenticated;

-- ---------------------------------------------------------------------------
-- 10. Políticas (RLS): se borran las anteriores y se crean por rol
-- ---------------------------------------------------------------------------
DO $$
DECLARE r record;
BEGIN
  FOR r IN
    SELECT policyname, tablename FROM pg_policies
     WHERE schemaname = 'public'
       AND tablename IN ('laptops', 'assignments', 'biometric_devices', 'lawyers', 'pasantes',
                         'laptop_requests', 'rooms', 'incidents', 'maintenance_checks', 'user_roles')
  LOOP
    EXECUTE format('DROP POLICY IF EXISTS %I ON public.%I', r.policyname, r.tablename);
  END LOOP;
END $$;

ALTER TABLE laptops            ENABLE ROW LEVEL SECURITY;
ALTER TABLE assignments        ENABLE ROW LEVEL SECURITY;
ALTER TABLE biometric_devices  ENABLE ROW LEVEL SECURITY;
ALTER TABLE lawyers            ENABLE ROW LEVEL SECURITY;
ALTER TABLE pasantes           ENABLE ROW LEVEL SECURITY;
ALTER TABLE laptop_requests    ENABLE ROW LEVEL SECURITY;
ALTER TABLE rooms              ENABLE ROW LEVEL SECURITY;
ALTER TABLE incidents          ENABLE ROW LEVEL SECURITY;
ALTER TABLE maintenance_checks ENABLE ROW LEVEL SECURITY;
ALTER TABLE user_roles         ENABLE ROW LEVEL SECURITY;

-- Laptops: la vista pública las sigue viendo; solo administradores escriben.
CREATE POLICY laptops_select_all   ON laptops FOR SELECT USING (true);
CREATE POLICY laptops_admin_write  ON laptops FOR ALL TO authenticated USING (is_admin()) WITH CHECK (is_admin());

-- Salas: se ven públicamente (para reportar fallas); solo administradores escriben.
CREATE POLICY rooms_select_all     ON rooms FOR SELECT USING (true);
CREATE POLICY rooms_admin_write    ON rooms FOR ALL TO authenticated USING (is_admin()) WITH CHECK (is_admin());

-- Asignaciones: personal ve; administradores escriben. Recepción escribe por las funciones.
-- (Antes eran públicas; ahora el historial de quién usó cada equipo es solo para personal.)
CREATE POLICY assignments_staff_select ON assignments FOR SELECT TO authenticated USING (is_staff());
CREATE POLICY assignments_admin_write  ON assignments FOR ALL TO authenticated USING (is_admin()) WITH CHECK (is_admin());

-- Lectores: personal ve; administradores escriben.
CREATE POLICY biometric_staff_select ON biometric_devices FOR SELECT TO authenticated USING (is_staff());
CREATE POLICY biometric_admin_write  ON biometric_devices FOR ALL TO authenticated USING (is_admin()) WITH CHECK (is_admin());

-- Abogados y pasantes: se ven públicamente (el formulario de solicitud los usa);
-- administradores escriben. Pendiente de confirmar si recepción también puede agregar.
CREATE POLICY lawyers_select_all   ON lawyers  FOR SELECT USING (true);
CREATE POLICY lawyers_admin_write  ON lawyers  FOR ALL TO authenticated USING (is_admin()) WITH CHECK (is_admin());
CREATE POLICY pasantes_select_all  ON pasantes FOR SELECT USING (true);
CREATE POLICY pasantes_admin_write ON pasantes FOR ALL TO authenticated USING (is_admin()) WITH CHECK (is_admin());

-- Solicitudes: cualquiera crea una pendiente; solo administradores las ven completas y las atienden.
CREATE POLICY requests_insert_public ON laptop_requests FOR INSERT WITH CHECK (status = 'pendiente');
CREATE POLICY requests_staff_select  ON laptop_requests FOR SELECT TO authenticated USING (is_staff());
CREATE POLICY requests_admin_update  ON laptop_requests FOR UPDATE TO authenticated USING (is_admin()) WITH CHECK (is_admin());
CREATE POLICY requests_admin_delete  ON laptop_requests FOR DELETE TO authenticated USING (is_admin());

-- Bitácora: cualquiera reporta; personal ve; administradores atienden.
CREATE POLICY incidents_insert_public ON incidents FOR INSERT WITH CHECK (true);
CREATE POLICY incidents_staff_select  ON incidents FOR SELECT TO authenticated USING (is_staff());
CREATE POLICY incidents_admin_update  ON incidents FOR UPDATE TO authenticated USING (is_admin()) WITH CHECK (is_admin());
CREATE POLICY incidents_admin_delete  ON incidents FOR DELETE TO authenticated USING (is_admin());

-- Mantenimiento: solo administradores.
CREATE POLICY maintenance_admin_all ON maintenance_checks FOR ALL TO authenticated USING (is_admin()) WITH CHECK (is_admin());

-- Roles: cada quien ve el suyo; administradores ven y cambian todos.
CREATE POLICY user_roles_select_own   ON user_roles FOR SELECT TO authenticated USING (user_id = auth.uid() OR is_admin());
CREATE POLICY user_roles_admin_write  ON user_roles FOR ALL TO authenticated USING (is_admin()) WITH CHECK (is_admin());

-- ---------------------------------------------------------------------------
-- 11. Dar de alta a los usuarios (llenar antes de ejecutar)
--     Sin esto, nadie tendrá permisos después de aplicar la migración.
-- ---------------------------------------------------------------------------
-- INSERT INTO user_roles (user_id, role, display_name)
-- SELECT id, 'admin', 'Sistemas 1' FROM auth.users WHERE email = 'CORREO_SISTEMAS_1'
-- UNION ALL
-- SELECT id, 'admin', 'Sistemas 2' FROM auth.users WHERE email = 'CORREO_SISTEMAS_2'
-- UNION ALL
-- SELECT id, 'recepcion', 'Recepción 1' FROM auth.users WHERE email = 'CORREO_RECEPCION_1'
-- UNION ALL
-- SELECT id, 'recepcion', 'Recepción 2' FROM auth.users WHERE email = 'CORREO_RECEPCION_2'
-- ON CONFLICT (user_id) DO UPDATE SET role = EXCLUDED.role, display_name = EXCLUDED.display_name;

-- ---------------------------------------------------------------------------
-- 12. Salas de la notaría (8 laptops de sala, una por sala según lo indicado)
--     Las 5 laptops de firmas a calle no llevan sala (location_type = 'calle').
-- ---------------------------------------------------------------------------
INSERT INTO rooms (name) VALUES
  ('Sala 3'), ('Sala 4'), ('Sala 5'), ('Sala 6'),
  ('Sala 7'), ('Sala 8'), ('Sala 9'), ('Sala 11')
ON CONFLICT (name) DO NOTHING;
