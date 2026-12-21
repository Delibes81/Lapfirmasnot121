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

-- ---------- 2. Salas y grupos de laptops ----------
-- Cada laptop pertenece a un grupo: 'sala' (8, una por sala, fija) o 'calle' (5).
-- El número 5 es inventario, no una restricción: si llega otra laptop de calle no hay que cambiar el esquema.
CREATE TYPE laptop_pool AS ENUM ('sala', 'calle');
ALTER TABLE laptops ADD COLUMN pool laptop_pool NOT NULL DEFAULT 'sala';
ALTER TABLE laptops ADD CONSTRAINT laptops_id_pool_key UNIQUE (id, pool);

-- 8 salas: 3, 4, 5, 6, 7, 8, 9 y 11. Cada sala tiene EXACTAMENTE una laptop, y esa laptop no está en otra sala.
CREATE TABLE rooms (
  id          uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  number      smallint UNIQUE NOT NULL,                 -- 3, 4, 5, 6, 7, 8, 9, 11
  name        text GENERATED ALWAYS AS ('Sala ' || number) STORED,
  laptop_id   text NOT NULL UNIQUE,                     -- 1 sala <-> 1 laptop
  laptop_pool laptop_pool NOT NULL DEFAULT 'sala' CHECK (laptop_pool = 'sala'),
  FOREIGN KEY (laptop_id, laptop_pool) REFERENCES laptops(id, pool) ON UPDATE CASCADE
  -- la FK compuesta impide ligar una laptop de firmas a calle a una sala
);
-- Laboratorio: la sala CONSERVA su laptop_id; la laptop pasa a condition = 'laboratorio'
-- y la sala queda "sin laptop" hasta return_from_lab. NO hay laptops temporales:
-- deliver_room_laptop rechaza la sala si su laptop no está 'disponible'.
-- Cambiar rooms.laptop_id es solo para un REEMPLAZO DEFINITIVO (la anterior se da de baja),
-- lo hace un admin vía RPC y queda en room_laptop_log.
CREATE TABLE room_laptop_log (
  id          bigint GENERATED ALWAYS AS IDENTITY PRIMARY KEY,
  room_id     uuid NOT NULL REFERENCES rooms(id),
  old_laptop  text,
  new_laptop  text NOT NULL,
  changed_by  uuid REFERENCES auth.users(id) DEFAULT auth.uid(),
  changed_at  timestamptz NOT NULL DEFAULT now()
);

-- Estado operativo (convive con `status` mientras se migra el flujo de calle):
--   disponible | entregada (recepción) | en_calle | con_falla | laboratorio | baja
CREATE TYPE laptop_condition AS ENUM ('disponible','entregada','en_calle','con_falla','laboratorio','baja');
ALTER TABLE laptops ADD COLUMN condition laptop_condition NOT NULL DEFAULT 'disponible';

-- ---------- 3. Lectores biométricos ----------
CREATE TYPE reader_status AS ENUM ('activo','con_falla','reportado_colegio','baja','reemplazo');
-- 'reemplazo' lo lleva el lector VIEJO: se va a desechar y su laptop queda esperando el nuevo.
-- Sigue ligado a la laptop (para saber cuál espera) hasta que llega el nuevo; entonces pasa a 'baja'.
-- Mientras la laptop no tenga un lector 'activo', solo se puede entregar para fe de hechos.

ALTER TABLE biometric_devices
  ADD COLUMN laptop_id      text REFERENCES laptops(id) ON DELETE SET NULL,
  ADD COLUMN status         reader_status NOT NULL DEFAULT 'activo',
  ADD COLUMN colegio_date   date,
  ADD COLUMN colegio_folio  text,
  ADD COLUMN replaces_id    uuid REFERENCES biometric_devices(id),   -- en el lector nuevo: a qué lector sustituyó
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
  -- Aplica a las 13 laptops (8 de sala + 5 de calle). Si una de calle está fuera el viernes,
  -- se guarda después con el mismo check_date.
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
-- La laptop de sala se presta a quien le toque la sala: pasante, asistente o abogado.
-- Pasantes y abogados ya tienen tabla; se agrega una igual para asistentes.
CREATE TABLE asistentes (
  id         uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  name       text UNIQUE NOT NULL,
  active     boolean NOT NULL DEFAULT true,
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now()
);

CREATE TYPE borrower_kind  AS ENUM ('pasante','asistente','abogado');
CREATE TYPE signature_type AS ENUM ('fe_hechos','biometrico_ine');

CREATE TABLE room_loans (
  id              bigint GENERATED ALWAYS AS IDENTITY PRIMARY KEY,
  room_id         uuid NOT NULL REFERENCES rooms(id),
  laptop_id       text NOT NULL REFERENCES laptops(id),   -- la laptop de la sala al momento del préstamo
                                                          -- (se guarda por si después se sustituye)
  borrower_kind   borrower_kind NOT NULL,                 -- a quién se le entregó
  pasante_id      uuid REFERENCES pasantes(id),
  asistente_id    uuid REFERENCES asistentes(id),
  lawyer_id       uuid REFERENCES lawyers(id),
  signature       signature_type NOT NULL,
  device_id       uuid REFERENCES biometric_devices(id),  -- lector usado (obligatorio si biométrico)
  -- Horas: solo entrega y regreso. La duración se calcula (received_at - delivered_at);
  -- no hay hora programada ni regreso estimado.
  delivered_at    timestamptz NOT NULL DEFAULT now(),
  received_at     timestamptz,
  delivered_by    uuid REFERENCES auth.users(id) DEFAULT auth.uid(),
  received_by     uuid REFERENCES auth.users(id),
  notes           text,
  CHECK (signature <> 'biometrico_ine' OR device_id IS NOT NULL),
  -- exactamente una persona, y que coincida con borrower_kind (FK reales, no texto)
  CHECK (num_nonnulls(pasante_id, asistente_id, lawyer_id) = 1),
  CHECK (  (borrower_kind = 'pasante'   AND pasante_id   IS NOT NULL)
        OR (borrower_kind = 'asistente' AND asistente_id IS NOT NULL)
        OR (borrower_kind = 'abogado'   AND lawyer_id    IS NOT NULL)),
  CHECK (received_at IS NULL OR received_at >= delivered_at)
);
CREATE UNIQUE INDEX one_open_loan_per_laptop ON room_loans(laptop_id) WHERE received_at IS NULL;

-- ---------- 8. Funciones (RPC) atómicas ----------
-- Cada una valida el rol, cambia la laptop y escribe el registro en UNA transacción
-- (hoy el front hace 2-3 llamadas separadas y puede quedar a medias).
--   deliver_room_laptop(room_id, borrower_kind, borrower_id, signature)                -> room_loans.id   [admin, recepción]
--       (la laptop se toma de rooms.laptop_id; recepción nunca elige laptop;
--        si signature = 'biometrico_ine', la laptop debe tener un lector 'activo';
--        falla si esa laptop no está 'disponible', p. ej. en laboratorio => sala sin laptop)
--   receive_room_laptop(loan_id, notes?)                                               [admin, recepción]
--   report_incident(laptop_id?, device_id?, category, description, blocks_use)          -> incidents.id
--       admin: cualquier equipo. recepción: solo si la laptop (o la laptop del lector) es pool = 'sala'.
--   resolve_incident(incident_id, resolution)
--   save_maintenance_check(laptop_id, check_date, battery, battery_pct, usb, notes)
--   send_to_lab(laptop_id, reason, provider?, expected_back?, reader_kept, maintenance_id?, incident_id?)  [solo admin]
--   return_from_lab(lab_visit_id, result)                                              [solo admin]
--   report_reader_to_colegio(device_id, colegio_date, colegio_folio, notes?)           [solo admin]
--   mark_reader_for_replacement(device_id, notes?)  lector -> 'reemplazo' (se va a desechar)  [solo admin]
--   install_new_reader(laptop_id, new_device_id)    el nuevo queda 'activo' y ligado a la laptop,
--       con replaces_id = el viejo; el viejo pasa a 'baja' y se desliga. Todo en una transacción.  [solo admin]
--   replace_room_laptop(room_id, new_laptop_id)   reemplazo definitivo; la anterior pasa a 'baja'  [solo admin]
--       (rechaza la llamada si la laptop actual tiene un envío a laboratorio abierto: no hay temporales)
--   assign_street_laptop / return_street_laptop  (= assignLaptop/returnLaptop actuales, movidas a SQL)

-- ---------- 9. RLS (resumen) ----------
-- Todas las tablas: ENABLE ROW LEVEL SECURITY, y se BORRAN las políticas
-- "Allow all operations for everyone" de laptops y assignments.
--   admin_sistemas : SELECT/INSERT/UPDATE/DELETE en todo.
--   recepcion      : SELECT en rooms, pasantes, asistentes, lawyers y room_loans;
--                    en laptops SOLO las de pool = 'sala'; en biometric_devices e incidents SOLO
--                    los ligados a laptops de sala. No ve las laptops de firmas a calle ni assignments.
--                    Ej.: CREATE POLICY recep_read ON laptops FOR SELECT TO authenticated
--                           USING (current_app_role() = 'recepcion' AND pool = 'sala');
--                    Sin INSERT/UPDATE/DELETE directo en ninguna tabla: escribe SOLO vía las RPC
--                    deliver_room_laptop, receive_room_laptop y report_incident, que rechazan
--                    cualquier laptop con pool = 'calle'. assignments (calle): sin acceso.
--   anon (vista pública sin sesión, se conserva):
--                    SIN acceso a ninguna tabla. Solo puede:
--                    - SELECT en la vista public_laptops (lo mismo que muestra hoy la vista pública)
--                    - SELECT en la vista public_lawyer_names (para el formulario de solicitud)
--                    - INSERT en laptop_requests, solo con status = 'pendiente'
--                    Se quitan: UPDATE anónimo en laptop_requests, INSERT anónimo en lawyers y
--                    biometric_devices, y "Allow all operations for everyone" en laptops y assignments.
--
-- CREATE VIEW public_laptops WITH (security_barrier) AS
--   SELECT l.id, l.name, l.brand, l.model, l.serial_number, l.status, l.condition,
--          r.name AS room_name, l.assigned_user, l.assigned_intern,
--          l.biometric_serial, l.default_biometric, l.includes_modem, l.includes_modem_cable,
--          l.assigned_at
--   FROM laptops l LEFT JOIN rooms r ON r.laptop_id = l.id
--   WHERE l.is_public;                       -- respeta el interruptor "pública" que ya existe
-- (vista con dueño postgres: lee la tabla aunque anon no tenga permiso sobre ella)
-- GRANT SELECT ON public_laptops TO anon;
--
-- CREATE VIEW public_lawyer_names AS SELECT id, name FROM lawyers;
-- GRANT SELECT ON public_lawyer_names TO anon;
--
-- CREATE POLICY anon_create_request ON laptop_requests FOR INSERT TO anon
--   WITH CHECK (status = 'pendiente');     -- anon no puede leer, aprobar ni rechazar solicitudes
-- Ejemplo:
-- CREATE POLICY admin_all ON laptops FOR ALL TO authenticated
--   USING (current_app_role() = 'admin_sistemas') WITH CHECK (current_app_role() = 'admin_sistemas');
-- CREATE POLICY staff_read ON laptops FOR SELECT TO authenticated
--   USING (current_app_role() IS NOT NULL);
