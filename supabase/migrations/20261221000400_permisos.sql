-- =====================================================================
-- Permisos (RLS).
--   admin_sistemas : ve y modifica todo.
--   recepcion      : solo lee salas, laptops DE SALA (y sus lectores y fallas), préstamos
--                    y las listas de personas. No escribe directo en ninguna tabla:
--                    solo vía deliver_room_laptop, receive_room_laptop y report_incident.
--                    No ve las laptops de firmas a calle ni su historial.
--   sin sesión     : no lee ninguna tabla. Solo las vistas public_laptops y
--                    public_lawyer_names, y puede crear solicitudes 'pendiente'.
-- =====================================================================

-- 1. Quitar TODAS las políticas anteriores (incluidas "Allow all operations for everyone").
DO $$
DECLARE r record;
BEGIN
  FOR r IN
    SELECT schemaname, tablename, policyname FROM pg_policies
    WHERE schemaname = 'public' AND tablename IN (
      'laptops','assignments','biometric_devices','lawyers','pasantes','laptop_requests','profiles',
      'rooms','room_laptop_log','biometric_status_log','incidents','maintenance_checks',
      'lab_visits','asistentes','room_loans')
  LOOP
    EXECUTE format('DROP POLICY %I ON %I.%I', r.policyname, r.schemaname, r.tablename);
  END LOOP;
END $$;

-- 2. RLS encendido en todo.
ALTER TABLE rooms                ENABLE ROW LEVEL SECURITY;
ALTER TABLE room_laptop_log      ENABLE ROW LEVEL SECURITY;
ALTER TABLE biometric_status_log ENABLE ROW LEVEL SECURITY;
ALTER TABLE incidents            ENABLE ROW LEVEL SECURITY;
ALTER TABLE maintenance_checks   ENABLE ROW LEVEL SECURITY;
ALTER TABLE lab_visits           ENABLE ROW LEVEL SECURITY;
ALTER TABLE asistentes           ENABLE ROW LEVEL SECURITY;
ALTER TABLE room_loans           ENABLE ROW LEVEL SECURITY;

-- 3. Sin sesión: nada sobre las tablas (además de RLS, sin privilegios).
REVOKE ALL ON ALL TABLES    IN SCHEMA public FROM anon;
REVOKE ALL ON ALL SEQUENCES IN SCHEMA public FROM anon;

-- 4. Administradores: todo.
DO $$
DECLARE t text;
BEGIN
  FOREACH t IN ARRAY ARRAY[
    'laptops','assignments','biometric_devices','lawyers','pasantes','laptop_requests','profiles',
    'rooms','room_laptop_log','biometric_status_log','incidents','maintenance_checks',
    'lab_visits','asistentes','room_loans'] LOOP
    EXECUTE format('CREATE POLICY admin_all ON %I FOR ALL TO authenticated
                    USING (is_admin()) WITH CHECK (is_admin())', t);
  END LOOP;
END $$;

-- 5. Recepción: solo lectura, y solo lo de sala.
CREATE POLICY staff_read ON rooms      FOR SELECT TO authenticated USING (is_staff());
CREATE POLICY staff_read ON room_loans FOR SELECT TO authenticated USING (is_staff());
CREATE POLICY staff_read ON pasantes   FOR SELECT TO authenticated USING (is_staff());
CREATE POLICY staff_read ON asistentes FOR SELECT TO authenticated USING (is_staff());
CREATE POLICY staff_read ON lawyers    FOR SELECT TO authenticated USING (is_staff());

CREATE POLICY recepcion_sala ON laptops FOR SELECT TO authenticated
  USING (current_app_role() = 'recepcion' AND pool = 'sala');

CREATE POLICY recepcion_sala ON biometric_devices FOR SELECT TO authenticated
  USING (current_app_role() = 'recepcion'
         AND laptop_id IN (SELECT id FROM laptops WHERE pool = 'sala'));

CREATE POLICY recepcion_sala ON incidents FOR SELECT TO authenticated
  USING (current_app_role() = 'recepcion'
         AND laptop_id IN (SELECT id FROM laptops WHERE pool = 'sala'));

-- Cada quien puede leer su propio perfil (para saber su rol al entrar).
CREATE POLICY own_profile ON profiles FOR SELECT TO authenticated USING (user_id = auth.uid());

-- 6. Vista pública (se conserva, en solo lectura).
-- Las vistas corren con los permisos de su dueño, así que leen laptops aunque anon no pueda.
-- Muestra lo mismo que hoy: solo las laptops marcadas como públicas.
-- Para las de sala, el estado y quién la tiene salen del préstamo de recepción.
CREATE OR REPLACE VIEW public_laptops WITH (security_barrier) AS
  SELECT l.id, l.name, l.brand, l.model, l.serial_number,
         CASE WHEN l.pool = 'sala' THEN
           CASE l.condition WHEN 'disponible' THEN 'disponible' WHEN 'entregada' THEN 'en-uso' ELSE 'mantenimiento' END
         ELSE l.status::text END AS status,
         l.condition, l.pool, r.name AS room_name,
         COALESCE(l.assigned_user, lo.borrower_name) AS assigned_user,
         l.assigned_intern, l.biometric_serial, l.default_biometric,
         l.includes_modem, l.includes_modem_cable,
         COALESCE(l.assigned_at, lo.delivered_at) AS assigned_at, l.is_public
  FROM laptops l
  LEFT JOIN rooms r ON r.laptop_id = l.id
  LEFT JOIN room_loans lo ON lo.laptop_id = l.id AND lo.received_at IS NULL
  WHERE COALESCE(l.is_public, true) AND l.condition <> 'baja';

CREATE OR REPLACE VIEW public_lawyer_names WITH (security_barrier) AS
  SELECT id, name FROM lawyers;

REVOKE ALL ON public_laptops, public_lawyer_names FROM PUBLIC;
GRANT SELECT ON public_laptops, public_lawyer_names TO anon, authenticated;

-- 7. Solicitudes desde la vista pública: crear y nada más.
GRANT INSERT ON laptop_requests TO anon;
CREATE POLICY public_create_request ON laptop_requests FOR INSERT TO anon, authenticated
  WITH CHECK (status = 'pendiente');

-- 8. Las tablas nuevas que se creen después tampoco quedan abiertas para anon por omisión.
ALTER DEFAULT PRIVILEGES IN SCHEMA public REVOKE ALL ON TABLES FROM anon;
